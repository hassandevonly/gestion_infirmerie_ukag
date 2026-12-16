import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { Consultations } from 'src/app/models/consultations/consultations';
import { Medicaments, isMedicamentActif } from 'src/app/models/medicaments/medicaments';
import { Utilisateurs } from 'src/app/models/utilisateurs/utilisateurs';
import { AuthService } from 'src/app/services/auth/auth.service';
import { ConsultationService } from 'src/app/services/consultation/realtime/consultation.service';
import { MedicamentsService } from 'src/app/services/medicaments/medicaments.service';
import { serializePrescription, PrescriptionLine } from 'src/app/models/consultations/prescription-line';
import {
  prescriptionAffecteStock,
  validatePrescriptionStock
} from 'src/app/utils/prescription-stock.util';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-new-consultation',
  templateUrl: './new-consultation.component.html',
  styleUrls: ['./new-consultation.component.scss']
})
export class NewConsultationComponent {
  userID = ''
  currentUserData?: Observable<Utilisateurs | null>
  userData!: Utilisateurs | undefined;
  consultForm!: FormGroup;

  realtimeData: Medicaments[] = [];
  filteredData: Medicaments[] = [];
  searchTerm: string = '';
  totalData = 0
  consultations: Medicaments[] = [];

  constructor(
    private fb: FormBuilder,
    private realConsult: ConsultationService,
    private router: ActivatedRoute,
    private authService: AuthService,
    private realMedicament: MedicamentsService

  ) {
    this.consultForm = this.fb.group({
      nom: ['', Validators.required], // Champ obligatoire
      prenom: ['', Validators.required], // Valeur par défaut: aujourd'hui
      genre: ['', Validators.required],
      age: ['', Validators.required],
      typePatient: ['', Validators.required],
      contact: ['', Validators.required],
      motif: ['', Validators.required],
      diagnostic: ['', Validators.required],
      prescriptionLignes: [[{ medicament: '', quantite: 1 }]],
      praticien: ['', Validators.required],
      matricule: [''],
    });

    const user = this.router.snapshot.data['user'];
    if (user && user.uid) {
      this.userID = user.uid;
      console.log("ID récupéré : " + this.userID);

      this.currentUserData = this.authService.getFilteredUserById(this.userID);
      if (this.currentUserData) {
        this.currentUserData.subscribe(
          data => {
            if (data) {
              console.log("Données utilisateur récupérées : ", data);
              this.userData = data;
              this.setPraticienConnecte();
            } else {
              console.error("Aucune donnée utilisateur trouvée pour l'ID : " + this.userID);
            }
          },
          error => {
            console.error("Erreur lors de la récupération des données utilisateur : ", error);
          }
        );
      }
    } else {
      console.error("L'utilisateur ou l'ID est null.");
    }
  }

  ngOnInit(): void {
    this.getAllConsultation();
    this.getAllMedicaments();
    this.authService.getCurrentUserProfile().subscribe(profile => {
      if (profile?.user) {
        this.userData = profile.user;
        this.setPraticienConnecte();
      }
    });
  }

  private getPraticienNomComplet(): string {
    if (!this.userData) {
      return '';
    }
    return `${this.userData.nom || ''} ${this.userData.prenom || ''}`.trim();
  }

  private setPraticienConnecte(): void {
    const praticien = this.getPraticienNomComplet();
    if (praticien) {
      this.consultForm.patchValue({ praticien });
    }
  }

  getAllConsultation() {
    this.realConsult.getAllConsultations().subscribe({
      next: (consultations) => {
        console.log("Consultations avec IDs: ", consultations);
        // Chaque consultation aura maintenant un id et toutes ses propriétés
      }
    });
  }

  //Initialisation du formulaire avec FormBuilder
  // initForm() {

  // }

  //Fonction pour soumettre le formulaire
  async onSubmit(): Promise<void> {
    if (!this.consultForm.valid) {
      return;
    }

    const lignes: PrescriptionLine[] = this.consultForm.value.prescriptionLignes;
    const medicaments = await firstValueFrom(this.realMedicament.getActiveMedicaments());
    const stockErrors = validatePrescriptionStock(medicaments, lignes);

    if (stockErrors.length) {
      await Swal.fire({
        icon: 'error',
        title: 'Stock insuffisant',
        html: stockErrors.join('<br>')
      });
      return;
    }

    const prescription = serializePrescription(lignes);
    const newConsultation: Consultations = {
      nom: this.consultForm.value.nom,
      prenom: this.consultForm.value.prenom,
      matricule: this.consultForm.value.matricule,
      age: this.consultForm.value.age,
      typePatient: this.consultForm.value.typePatient,
      sexe: this.consultForm.value.genre,
      telephone: this.consultForm.value.contact,
      motif: this.consultForm.value.motif,
      dateConsultation: new Date().toISOString().substring(0, 10),
      heureConsultation: new Date().toISOString().substring(11, 16),
      diagnostic: this.consultForm.value.diagnostic,
      traitement: prescription.traitement,
      praticien: this.consultForm.value.praticien,
      quantite: prescription.quantite,
      nom_medecin: this.consultForm.value.praticien,
      contact: this.userData?.contact,
      email: this.userData?.email
    };

    if (this.consultForm.value.typePatient == "Enseignant" || this.consultForm.value.typePatient == "Personnel" || this.consultForm.value.typePatient == "Autres") {
      newConsultation.matricule = "";
    }

    const utilisateur = {
      id: this.userID,
      nom: this.userData?.nom,
      prenom: this.userData?.prenom
    };
    const noteStock = `Prescription consultation — ${newConsultation.prenom} ${newConsultation.nom}`;
    let stockDeducted = false;

    try {
      if (prescriptionAffecteStock(lignes)) {
        await this.realMedicament.deductPrescriptionStock(lignes, utilisateur, noteStock);
        stockDeducted = true;
      }

      await this.realConsult.addConsultation(newConsultation);
      this.formReset();
    } catch (err: unknown) {
      if (stockDeducted) {
        try {
          await this.realMedicament.restorePrescriptionStock(
            lignes,
            utilisateur,
            `Annulation — échec enregistrement consultation (${newConsultation.prenom} ${newConsultation.nom})`
          );
        } catch {
          // ignore rollback failure
        }
      }

      const message = err instanceof Error ? err.message : 'Impossible d\'enregistrer la consultation.';
      await Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: message
      });
    }
  }

  formReset() {
    this.consultForm.reset({
      prescriptionLignes: [{ medicament: '', quantite: 1 }],
      praticien: this.getPraticienNomComplet()
    });
  }

  getAllMedicaments() {
    this.realMedicament.getActiveMedicaments().subscribe({
      next: (data) => {
        this.realtimeData = data.sort((a, b) => (a.nom_commercial || '').localeCompare(b.nom_commercial || ''));
        this.filteredData = this.realtimeData.filter(isMedicamentActif);
        this.totalData = this.filteredData.length;
      },
      error: (err) => {
        console.error('Erreur lors de la récupération des medicaments:', err);
      }
    });
  }

  filterMedicaments(): void {
    const term = this.searchTerm.toLowerCase();
    this.filteredData = this.realtimeData
      .filter(medoc =>
        (medoc.nom_commercial?.toLowerCase().includes(term) || '') ||
        (medoc.categorie ?? '').toLowerCase().includes(term) ||
        (medoc.forme ?? '').toLowerCase().includes(term)
      )
      .sort((a, b) => (a.nom_commercial ?? '').localeCompare(b.nom_commercial ?? '')); // Sort alphabetically
  }

}
