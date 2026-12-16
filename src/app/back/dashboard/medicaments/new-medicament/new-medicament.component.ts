import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Medicaments } from 'src/app/models/medicaments/medicaments';
import { SEUIL_STOCK_MINIMUM } from 'src/app/models/medicaments/stock.constants';
import { Utilisateurs } from 'src/app/models/utilisateurs/utilisateurs';
import { AuthService } from 'src/app/services/auth/auth.service';
import { HistoApprovisionnementsService } from 'src/app/services/histo-approvisionnements/histo-approvisionnements.service';
import { MedicamentsService } from 'src/app/services/medicaments/medicaments.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-new-medicament',
  templateUrl: './new-medicament.component.html',
  styleUrls: ['./new-medicament.component.scss']
})
export class NewMedicamentComponent implements OnInit {
  medocForm!: FormGroup;
  userData?: Utilisateurs;
  saving = false;
  readonly seuilMinimum = SEUIL_STOCK_MINIMUM;

  constructor(
    private fb: FormBuilder,
    private medocService: MedicamentsService,
    private histoService: HistoApprovisionnementsService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.medocForm = this.fb.group({
      nom_commercial: ['', Validators.required],
      nom_generique: ['', Validators.required],
      categorie: ['', Validators.required],
      forme: ['', Validators.required],
      date_peremption: ['']
    });
  }

  ngOnInit(): void {
    const user = this.route.snapshot.data['user'];
    if (user?.uid) {
      this.authService.getFilteredUserById(user.uid)?.subscribe(data => {
        if (data) this.userData = data;
      });
    }
  }

  onSubmitAjout(): void {
    if (this.medocForm.invalid || this.saving) {
      this.medocForm.markAllAsTouched();
      return;
    }

    this.saving = true;
    const v = this.medocForm.value;
    const newMedoc: Medicaments = {
      nom_commercial: v.nom_commercial,
      nom_generique: v.nom_generique,
      categorie: v.categorie,
      forme: v.forme,
      quantite_dispo: 0,
      seuil_minimum: SEUIL_STOCK_MINIMUM,
      date_peremption: v.date_peremption || '',
      date_entree_stock: new Date().toISOString(),
      is_active: true
    };

    this.medocService.addMedicament(newMedoc).then(() => {
      this.histoService.addHistorique({
        nom_utilisateur: `${this.userData?.nom || ''} ${this.userData?.prenom || ''}`.trim(),
        utilisateur_id: this.userData?.id,
        date_action: new Date().toISOString(),
        type_action: 'Création',
        nom_medicament: newMedoc.nom_commercial,
        texte_sur_action: `Ajout du médicament ${newMedoc.nom_commercial} au catalogue (stock à ajuster)`
      });
      Swal.fire({
        icon: 'success',
        title: 'Médicament enregistré',
        text: 'Le produit a été créé. Passez par Ajustement de stock pour renseigner la quantité.',
        showCancelButton: true,
        confirmButtonText: 'Ajuster le stock',
        cancelButtonText: 'Voir la liste'
      }).then(result => {
        this.medocForm.reset();
        if (result.isConfirmed) {
          this.router.navigate(['/dashboard/medicaments/ajustement-stock']);
        } else if (result.dismiss === Swal.DismissReason.cancel) {
          this.router.navigate(['/dashboard/medicaments/list-medicament']);
        }
      });
    }).catch(() => {
      Swal.fire({ icon: 'error', title: 'Erreur', text: 'Impossible d\'ajouter le médicament.' });
    }).finally(() => {
      this.saving = false;
    });
  }

  annuler(): void {
    this.router.navigate(['/dashboard/medicaments/list-medicament']);
  }
}
