import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Medicaments } from 'src/app/models/medicaments/medicaments';
import { AuthService } from 'src/app/services/auth/auth.service';
import { MedicamentsService } from 'src/app/services/medicaments/medicaments.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-ajustement-stock',
  templateUrl: './ajustement-stock.component.html',
  styleUrls: ['./ajustement-stock.component.scss']
})
export class AjustementStockComponent implements OnInit {
  form!: FormGroup;
  medicaments: Medicaments[] = [];
  userData: { id?: string; nom?: string; prenom?: string } = {};
  loading = false;

  constructor(
    private fb: FormBuilder,
    private medicamentsService: MedicamentsService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.form = this.fb.group({
      medicament_id: ['', Validators.required],
      type_operation: ['Entrée', Validators.required],
      quantite: [1, [Validators.required, Validators.min(1)]],
      note: ['']
    });

    const user = this.route.snapshot.data['user'];
    if (user?.uid) {
      this.authService.getFilteredUserById(user.uid)?.subscribe(u => {
        if (u) {
          this.userData = { id: u.id, nom: u.nom, prenom: u.prenom };
        }
      });
    }
  }

  ngOnInit(): void {
    this.medicamentsService.getActiveMedicaments().subscribe(data => {
      this.medicaments = data.sort((a, b) =>
        (a.nom_commercial || '').localeCompare(b.nom_commercial || '')
      );
      const preselect = this.route.snapshot.queryParamMap.get('medicamentId');
      if (preselect) {
        this.form.patchValue({ medicament_id: preselect });
      }
    });
  }

  get selectedMedoc(): Medicaments | undefined {
    const id = this.form.value.medicament_id;
    return this.medicaments.find(m => m.id === id);
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid || !this.selectedMedoc) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    const { type_operation, quantite, note } = this.form.value;

    try {
      await this.medicamentsService.adjustStock(
        this.selectedMedoc,
        type_operation,
        Number(quantite),
        note,
        this.userData
      );
      await Swal.fire({
        icon: 'success',
        title: 'Stock mis à jour',
        text: `${type_operation} de ${quantite} unité(s) enregistrée.`,
        timer: 2000,
        showConfirmButton: false
      });
      this.form.reset({ type_operation: 'Entrée', quantite: 1 });
    } catch (err: any) {
      await Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: err?.message || 'Impossible d\'ajuster le stock.'
      });
    } finally {
      this.loading = false;
    }
  }

  annuler(): void {
    this.form.reset({ type_operation: 'Entrée', quantite: 1 });
    this.router.navigate(['/dashboard/medicaments/list-medicament']);
  }
}
