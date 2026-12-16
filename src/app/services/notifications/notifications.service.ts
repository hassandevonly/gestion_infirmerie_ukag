import { Injectable } from '@angular/core';
import { firstValueFrom, map, Observable } from 'rxjs';
import { AppNotification } from 'src/app/models/notifications/notification';
import { isMedicamentActif, Medicaments } from 'src/app/models/medicaments/medicaments';
import { ApiService } from '../api/api.service';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  constructor(private api: ApiService) {}

  getAll(): Observable<AppNotification[]> {
    return this.api.get<AppNotification[]>('/notifications');
  }

  getUnreadCount(): Observable<number> {
    return this.getAll().pipe(map(list => list.filter(n => !n.lu).length));
  }

  add(notification: AppNotification): Promise<void> {
    return firstValueFrom(this.api.post('/notifications', notification)).then(() => undefined);
  }

  markAsRead(id: string): Promise<void> {
    return firstValueFrom(this.api.patch(`/notifications/${id}/read`, {})).then(() => undefined);
  }

  markAllAsRead(): Promise<void> {
    return firstValueFrom(this.api.post('/notifications/read-all', {})).then(() => undefined);
  }

  syncStockAlerts(medicaments: Medicaments[]): void {
    const today = new Date().toISOString().substring(0, 10);
    medicaments.filter(isMedicamentActif).forEach(medoc => {
      const nom = medoc.nom_commercial || 'Médicament';
      const qty = medoc.quantite_dispo ?? 0;
      const seuil = medoc.seuil_minimum ?? 0;
      if (qty <= 0) {
        this.addIfNew(`${today}-rupture-${medoc.id}`, {
          titre: 'Rupture de stock',
          message: `${nom} est en rupture de stock.`,
          type: 'rupture',
          date: new Date().toISOString(),
          lu: false,
          roles: ['Admin', 'Logistique', 'Gestionnaire']
        });
      } else if (seuil > 0 && qty <= seuil) {
        this.addIfNew(`${today}-seuil-${medoc.id}`, {
          titre: 'Stock critique',
          message: `${nom} : ${qty} unité(s) restante(s) (seuil : ${seuil}).`,
          type: 'stock_critique',
          date: new Date().toISOString(),
          lu: false,
          roles: ['Admin', 'Logistique', 'Gestionnaire']
        });
      }
    });
  }

  notifyAjustementStock(nom: string, type: string, quantite: number, utilisateur: string): Promise<void> {
    return this.add({
      titre: 'Ajustement de stock',
      message: `${type} de ${quantite} unité(s) pour ${nom} par ${utilisateur}.`,
      type: 'ajustement_stock',
      date: new Date().toISOString(),
      lu: false,
      roles: ['Admin', 'Logistique', 'Gestionnaire']
    });
  }

  notifyConsultation(patient: string): Promise<void> {
    return this.add({
      titre: 'Nouvelle consultation',
      message: `Consultation enregistrée pour ${patient}.`,
      type: 'consultation',
      date: new Date().toISOString(),
      lu: false,
      roles: ['Admin', 'Medecin', 'Gestionnaire']
    });
  }

  private addIfNew(key: string, notification: AppNotification): void {
    this.add({ ...notification, id: key }).catch(() => undefined);
  }
}
