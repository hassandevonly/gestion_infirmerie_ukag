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
  selector: 'app-edit-medicament',
  templateUrl: './edit-medicament.component.html',
  styleUrls: ['./edit-medicament.component.scss']
})
export class EditMedicamentComponent implements OnInit {
  medocForm!: FormGroup;
  id = '';
  loading = true;
  medocLoaded = false;
  stockActuel = 0;
  userData?: Utilisateurs;

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private medicamentsService: MedicamentsService,
    private histoService: HistoApprovisionnementsService,
    private fb: FormBuilder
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

    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (!id) {
        this.loading = false;
        return;
      }
      this.id = id;
      this.medicamentsService.getMedicamentById(id).subscribe(medoc => {
        this.loading = false;
        if (medoc) {
          this.medocLoaded = true;
          this.stockActuel = medoc.quantite_dispo ?? 0;
          this.medocForm.patchValue({
            nom_commercial: medoc.nom_commercial || '',
            nom_generique: medoc.nom_generique || '',
            categorie: medoc.categorie || '',
            forme: medoc.forme || '',
            date_peremption: medoc.date_peremption || ''
          });
        }
      });
    });
  }

  onSubmit(): void {
    if (this.medocForm.invalid || !this.id) return;

    const value: Medicaments = {
      ...this.medocForm.value,
      quantite_dispo: this.stockActuel,
      seuil_minimum: SEUIL_STOCK_MINIMUM,
      is_active: true
    };

    this.medicamentsService.updateMedicament(this.id, value).then(() => {
      this.histoService.addHistorique({
        nom_utilisateur: `${this.userData?.nom || ''} ${this.userData?.prenom || ''}`.trim(),
        utilisateur_id: this.userData?.id,
        date_action: new Date().toISOString(),
        type_action: 'Modification',
        nom_medicament: value.nom_commercial,
        medicament_id: this.id,
        texte_sur_action: `Modification du médicament ${value.nom_commercial}`
      });
      Swal.fire({ icon: 'success', title: 'Médicament modifié', timer: 1500, showConfirmButton: false });
      this.router.navigate(['/dashboard/medicaments/list-medicament']);
    }).catch(() => {
      Swal.fire({ icon: 'error', title: 'Erreur', text: 'Impossible de modifier le médicament.' });
    });
  }

  annuler(): void {
    this.router.navigate(['/dashboard/medicaments/list-medicament']);
  }
}
