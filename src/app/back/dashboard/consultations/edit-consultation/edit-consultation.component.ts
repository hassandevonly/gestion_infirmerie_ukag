import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom, take } from 'rxjs';
import { Consultations } from 'src/app/models/consultations/consultations';
import { Medicaments, isMedicamentActif } from 'src/app/models/medicaments/medicaments';
import { Utilisateurs } from 'src/app/models/utilisateurs/utilisateurs';
import { AuthService } from 'src/app/services/auth/auth.service';
import { ConsultationService } from 'src/app/services/consultation/realtime/consultation.service';
import { MedicamentsService } from 'src/app/services/medicaments/medicaments.service';
import { UtilisateursService } from 'src/app/services/utilisateurs/utilisateurs.service';
import Swal from 'sweetalert2';
import {
  parsePrescription,
  PrescriptionLine,
  serializePrescription
} from 'src/app/models/consultations/prescription-line';
import {
  computePrescriptionStockDelta,
  validatePrescriptionDelta
} from 'src/app/utils/prescription-stock.util';

@Component({
  selector: 'app-edit-consultation',
  templateUrl: './edit-consultation.component.html',
  styleUrls: ['./edit-consultation.component.scss']
})
export class EditConsultationComponent implements OnInit {
  consultForm!: FormGroup;
  id = '';
  loading = true;
  loadError = false;
  medecins: Utilisateurs[] = [];
  filteredData: Medicaments[] = [];
  praticienCourant = '';
  saving = false;
  userID = '';
  userData?: Utilisateurs;
  private originalConsultation?: Consultations;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private realConsult: ConsultationService,
    private realMedicament: MedicamentsService,
    private usersService: UtilisateursService,
    private authService: AuthService
  ) {
    this.consultForm = this.fb.group({
      nom: ['', Validators.required],
      prenom: ['', Validators.required],
      genre: ['', Validators.required],
      age: ['', Validators.required],
      typePatient: ['', Validators.required],
      matricule: [''],
      contact: ['', Validators.required],
      motif: ['', Validators.required],
      diagnostic: ['', Validators.required],
      prescriptionLignes: [[{ medicament: '', quantite: 1 }]],
      praticien: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    const user = this.route.snapshot.data['user'];
    if (user?.uid) {
      this.userID = user.uid;
      this.authService.getFilteredUserById(this.userID).pipe(take(1)).subscribe(data => {
        if (data) {
          this.userData = data;
        }
      });
    }

    if (!this.id) {
      this.router.navigate(['/dashboard/consultation/all-consultation']);
      return;
    }

    this.chargerMedicaments();
    this.chargerMedecins();
    this.chargerConsultation();
  }

  private chargerConsultation(): void {
    this.loading = true;
    this.realConsult.getConsultationById(this.id).pipe(take(1)).subscribe({
      next: data => {
        if (!data) {
          this.loadError = true;
          this.loading = false;
          return;
        }

        this.originalConsultation = { ...data, id: this.id };
        this.praticienCourant = data.nom_medecin || data.praticien || '';

        this.consultForm.patchValue({
          nom: data.nom || '',
          prenom: data.prenom || '',
          genre: this.normaliserSexe(data.sexe),
          age: data.age ?? '',
          typePatient: data.typePatient || 'Etudiant',
          matricule: data.matricule || '',
          contact: data.telephone || '',
          motif: data.motif || '',
          diagnostic: data.diagnostic || '',
          prescriptionLignes: parsePrescription(data.traitement, data.quantite),
          praticien: this.praticienCourant
        });

        this.loading = false;
      },
      error: () => {
        this.loadError = true;
        this.loading = false;
      }
    });
  }

  private chargerMedicaments(): void {
    this.realMedicament.getActiveMedicaments().subscribe({
      next: data => {
        this.filteredData = data
          .filter(isMedicamentActif)
          .sort((a, b) =>
            (a.nom_commercial || '').localeCompare(b.nom_commercial || '')
          );
      }
    });
  }

  private chargerMedecins(): void {
    this.usersService.getUtilisateursMedecins().subscribe({
      next: data => {
        this.medecins = data;
      }
    });
  }

  medecinDansListe(nom: string): boolean {
    return this.medecins.some(m => `${m.nom} ${m.prenom}`.trim() === nom.trim());
  }

  normaliserSexe(sexe?: string): string {
    if (!sexe) return '';
    const s = sexe.toLowerCase();
    if (s === 'homme' || s === 'masculin' || s === 'm') return 'Homme';
    if (s === 'femme' || s === 'féminin' || s === 'feminin' || s === 'f') return 'Femme';
    return sexe;
  }

  async onSubmit(): Promise<void> {
    if (this.consultForm.invalid || !this.id) {
      this.consultForm.markAllAsTouched();
      Swal.fire({
        icon: 'warning',
        title: 'Formulaire incomplet',
        text: 'Veuillez remplir tous les champs obligatoires (dont le praticien).'
      });
      return;
    }

    const v = this.consultForm.value;
    const praticien = (v.praticien || this.praticienCourant || '').trim();
    const medecin = this.medecins.find(m => `${m.nom} ${m.prenom}`.trim() === praticien);
    const newLignes: PrescriptionLine[] = v.prescriptionLignes;
    const oldLignes = parsePrescription(
      this.originalConsultation?.traitement,
      this.originalConsultation?.quantite
    );
    const medicaments = await firstValueFrom(this.realMedicament.getAllMedicaments());
    const delta = computePrescriptionStockDelta(oldLignes, newLignes);

    const stockErrors = validatePrescriptionDelta(medicaments, delta);

    if (stockErrors.length) {
      await Swal.fire({
        icon: 'error',
        title: 'Stock insuffisant',
        html: stockErrors.join('<br>')
      });
      return;
    }

    const prescription = serializePrescription(newLignes);
    const updatedConsultation: Consultations = {
      nom: (v.nom || '').trim(),
      prenom: (v.prenom || '').trim(),
      matricule: (v.matricule || '').trim(),
      age: Number(v.age),
      typePatient: v.typePatient,
      sexe: v.genre,
      telephone: (v.contact || '').trim(),
      motif: (v.motif || '').trim(),
      dateConsultation: this.originalConsultation?.dateConsultation || new Date().toISOString().substring(0, 10),
      heureConsultation: this.originalConsultation?.heureConsultation || new Date().toISOString().substring(11, 16),
      diagnostic: (v.diagnostic || '').trim(),
      traitement: prescription.traitement,
      praticien,
      quantite: prescription.quantite,
      nom_medecin: praticien,
      contact: medecin?.contact ?? this.originalConsultation?.contact ?? '',
      email: medecin?.email ?? this.originalConsultation?.email ?? ''
    };

    if (['Enseignant', 'Personnel', 'Autres'].includes(v.typePatient)) {
      updatedConsultation.matricule = '';
    }

    const utilisateur = {
      id: this.userID,
      nom: this.userData?.nom,
      prenom: this.userData?.prenom
    };
    const noteStock = `Modification prescription — consultation ${this.id}`;
    let stockUpdated = false;

    this.saving = true;
    try {
      if (delta.size) {
        await this.realMedicament.applyPrescriptionStockDelta(delta, utilisateur, noteStock);
        stockUpdated = true;
      }

      await this.realConsult.updateConsultation(this.id, updatedConsultation);
      this.router.navigate(['/dashboard/consultations/show-consultation', this.id]);
    } catch (err: unknown) {
      if (stockUpdated) {
        const reverseDelta = new Map<string, number>();
        delta.forEach((qty, name) => reverseDelta.set(name, -qty));
        try {
          await this.realMedicament.applyPrescriptionStockDelta(
            reverseDelta,
            utilisateur,
            `Annulation — échec modification consultation ${this.id}`
          );
        } catch {
          // ignore rollback failure
        }
      }

      const message = err instanceof Error ? err.message : 'Impossible de mettre à jour la consultation.';
      await Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: message
      });
    } finally {
      this.saving = false;
    }
  }

  formReset(): void {
    this.router.navigate(['/dashboard/consultation/all-consultation']);
  }
}
