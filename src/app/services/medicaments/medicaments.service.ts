import { Injectable } from '@angular/core';
import { firstValueFrom, map, Observable, tap } from 'rxjs';
import { PrescriptionLine } from 'src/app/models/consultations/prescription-line';
import { HistoApprovisionnement } from 'src/app/models/medicaments/histo-approvisionnement';
import { isMedicamentActif, Medicaments } from 'src/app/models/medicaments/medicaments';
import { SEUIL_STOCK_MINIMUM } from 'src/app/models/medicaments/stock.constants';
import { aggregatePrescriptionQuantities } from 'src/app/utils/prescription-stock.util';
import { ApiService } from '../api/api.service';
import { EmailAlertService } from '../email/email-alert.service';
import { NotificationsService } from '../notifications/notifications.service';
import Swal from 'sweetalert2';

@Injectable({ providedIn: 'root' })
export class MedicamentsService {
  constructor(
    private api: ApiService,
    private notificationsService: NotificationsService,
    private emailAlertService: EmailAlertService
  ) {}

  getAllMedicaments(): Observable<Medicaments[]> {
    return this.api.get<Medicaments[]>('/medicaments').pipe(
      tap(medicaments => this.notificationsService.syncStockAlerts(medicaments))
    );
  }

  getActiveMedicaments(): Observable<Medicaments[]> {
    return this.getAllMedicaments().pipe(map(list => list.filter(isMedicamentActif)));
  }

  addMedicament(medicament: Medicaments): Promise<any> {
    const payload = {
      ...medicament,
      quantite_dispo: medicament.quantite_dispo ?? 0,
      seuil_minimum: SEUIL_STOCK_MINIMUM,
      is_active: medicament.is_active !== false
    };
    return firstValueFrom(this.api.post('/medicaments', payload)).then(ref => {
      Swal.fire({ icon: 'success', title: 'Succès', text: 'Médicament ajouté avec succès', timer: 1500, showConfirmButton: false });
      return ref;
    }).catch(error => {
      Swal.fire({ icon: 'error', title: 'Erreur', text: 'Erreur lors de l\'ajout du médicament', confirmButtonText: 'OK' });
      throw error;
    });
  }

  getMedicamentById(id: string): Observable<Medicaments | null> {
    return this.api.get<Medicaments | null>(`/medicaments/${id}`);
  }

  getMedicamentByName(name: string): Observable<Medicaments[]> {
    return this.api.get<Medicaments[]>(`/medicaments/by-name/${encodeURIComponent(name)}`);
  }

  updateMedicament(id: string, value: Medicaments): Promise<void> {
    return firstValueFrom(this.api.put(`/medicaments/${id}`, {
      ...value,
      seuil_minimum: SEUIL_STOCK_MINIMUM,
      is_active: value.is_active !== false
    })).then(() => undefined);
  }

  updateMedicamentQuantity(id: string, newQuantity: number): Promise<void> {
    return firstValueFrom(this.api.patch(`/medicaments/${id}/quantity`, { quantite_dispo: newQuantity })).then(() => undefined);
  }

  async deleteMedicament(id: string): Promise<void> {
    return this.setMedicamentActive(id, false);
  }

  async setMedicamentActive(id: string, active: boolean): Promise<void> {
    const result = await Swal.fire({
      title: active ? 'Activer ce médicament ?' : 'Désactiver ce médicament ?',
      text: active
        ? 'Le médicament sera de nouveau visible dans les listes actives.'
        : 'Le médicament sera masqué des listes actives (aucune suppression définitive).',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: active ? 'Activer' : 'Désactiver',
      cancelButtonText: 'Annuler'
    });
    if (result.isConfirmed) {
      await firstValueFrom(this.api.patch(`/medicaments/${id}/active`, { is_active: active }));
      await Swal.fire({
        icon: 'success',
        title: active ? 'Activé' : 'Désactivé',
        text: `Médicament ${active ? 'activé' : 'désactivé'} avec succès.`,
        timer: 1500,
        showConfirmButton: false
      });
    }
  }

  async adjustStock(
    medoc: Medicaments,
    type: 'Entrée' | 'Sortie',
    quantite: number,
    note: string,
    utilisateur: { id?: string; nom?: string; prenom?: string }
  ): Promise<void> {
    if (!medoc.id) {
      throw new Error('Médicament invalide.');
    }
    const fresh = await firstValueFrom(this.getMedicamentById(medoc.id));
    const current = fresh ?? medoc;
    const stock = current.quantite_dispo ?? 0;
    const nom = current.nom_commercial || 'Médicament';
    if (quantite <= 0) {
      throw new Error('La quantité doit être supérieure à 0.');
    }
    let newQty = stock;
    if (type === 'Entrée') {
      newQty = stock + quantite;
    } else {
      if (quantite > stock) {
        throw new Error(`Stock insuffisant pour ${nom}. Disponible : ${stock}, demandé : ${quantite}.`);
      }
      newQty = stock - quantite;
    }
    await this.updateMedicamentQuantity(medoc.id, newQty);
    const histo: HistoApprovisionnement = {
      nom_utilisateur: `${utilisateur.nom || ''} ${utilisateur.prenom || ''}`.trim(),
      utilisateur_id: utilisateur.id,
      date_action: new Date().toISOString(),
      type_action: type,
      nom_medicament: nom,
      medicament_id: medoc.id,
      quantite,
      texte_sur_action: note || `${type} de ${quantite} unité(s)`
    };
    await firstValueFrom(this.api.post('/historique', histo));
    await this.notificationsService.notifyAjustementStock(nom, type, quantite, histo.nom_utilisateur || 'Utilisateur');
    const seuil = current.seuil_minimum ?? 0;
    if (newQty <= 0) {
      this.emailAlertService.alertRupture(nom);
    } else if (seuil > 0 && newQty <= seuil) {
      this.emailAlertService.alertStockCritique(nom, newQty, seuil);
    }
  }

  async deductPrescriptionStock(
    lignes: PrescriptionLine[],
    utilisateur: { id?: string; nom?: string; prenom?: string },
    note: string
  ): Promise<void> {
    for (const [name, qty] of aggregatePrescriptionQuantities(lignes)) {
      const medocs = await firstValueFrom(this.getMedicamentByName(name));
      const medoc = medocs[0];
      if (!medoc?.id) {
        throw new Error(`Médicament introuvable : ${name}`);
      }
      await this.adjustStock(medoc, 'Sortie', qty, note, utilisateur);
    }
  }

  async restorePrescriptionStock(
    lignes: PrescriptionLine[],
    utilisateur: { id?: string; nom?: string; prenom?: string },
    note: string
  ): Promise<void> {
    for (const [name, qty] of aggregatePrescriptionQuantities(lignes)) {
      const medocs = await firstValueFrom(this.getMedicamentByName(name));
      const medoc = medocs[0];
      if (!medoc?.id) {
        continue;
      }
      await this.adjustStock(medoc, 'Entrée', qty, note, utilisateur);
    }
  }

  async applyPrescriptionStockDelta(
    delta: Map<string, number>,
    utilisateur: { id?: string; nom?: string; prenom?: string },
    note: string
  ): Promise<void> {
    for (const [name, qty] of delta) {
      const medocs = await firstValueFrom(this.getMedicamentByName(name));
      const medoc = medocs[0];
      if (!medoc?.id) {
        throw new Error(`Médicament introuvable : ${name}`);
      }
      if (qty > 0) {
        await this.adjustStock(medoc, 'Sortie', qty, note, utilisateur);
      } else if (qty < 0) {
        await this.adjustStock(medoc, 'Entrée', -qty, note, utilisateur);
      }
    }
  }
}
