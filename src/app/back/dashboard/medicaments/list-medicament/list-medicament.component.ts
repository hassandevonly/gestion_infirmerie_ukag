import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { first } from 'rxjs';
import { canManageMedicaments } from 'src/app/constants/role-permissions';
import { isMedicamentActif, Medicaments } from 'src/app/models/medicaments/medicaments';
import { AuthService } from 'src/app/services/auth/auth.service';
import { MedicamentsService } from 'src/app/services/medicaments/medicaments.service';
import { exportToCsv } from 'src/app/utils/export.util';

type StatutFiltre = 'actifs' | 'inactifs' | 'tous';

@Component({
  selector: 'app-list-medicament',
  templateUrl: './list-medicament.component.html',
  styleUrls: ['./list-medicament.component.scss']
})
export class ListMedicamentComponent implements OnInit {
  realtimeData: Medicaments[] = [];
  filteredData: Medicaments[] = [];
  searchTerm = '';
  statutFiltre: StatutFiltre = 'actifs';
  role: string | null = null;
  loading = true;
  readonly isMedicamentActif = isMedicamentActif;
  readonly canManageMedicaments = canManageMedicaments;

  constructor(
    private realMedicament: MedicamentsService,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.authService.getUserRole().pipe(first()).subscribe(role => this.role = role);
    this.loadMedicaments();
  }

  loadMedicaments(): void {
    this.loading = true;
    this.realMedicament.getAllMedicaments().subscribe({
      next: data => {
        this.realtimeData = data.sort((a, b) =>
          (a.nom_commercial || '').localeCompare(b.nom_commercial || '')
        );
        this.applyFilters();
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  applyFilters(): void {
    const term = this.searchTerm.toLowerCase();
    this.filteredData = this.realtimeData
      .filter(medoc => {
        const matchSearch =
          (medoc.nom_commercial?.toLowerCase().includes(term) || '') ||
          (medoc.categorie ?? '').toLowerCase().includes(term) ||
          (medoc.forme ?? '').toLowerCase().includes(term);
        const actif = isMedicamentActif(medoc);
        const matchStatut =
          this.statutFiltre === 'tous' ||
          (this.statutFiltre === 'actifs' && actif) ||
          (this.statutFiltre === 'inactifs' && !actif);
        return matchSearch && matchStatut;
      });
  }

  filterMedicaments(): void {
    this.applyFilters();
  }

  onStatutChange(): void {
    this.applyFilters();
  }

  getStatutLabel(medoc: Medicaments): string {
    return isMedicamentActif(medoc) ? 'Actif' : 'Inactif';
  }

  canToggleStatus(): boolean {
    return this.role === 'Admin' || this.role === 'Gestionnaire';
  }

  viewMedicament(medoc: Medicaments): void {
    this.router.navigate(['/dashboard/medicaments/detail-medicament', medoc.id]);
  }

  editMedicament(medoc: Medicaments): void {
    this.router.navigate(['/dashboard/medicaments/edit-medicament', medoc.id]);
  }

  ajusterStock(medoc: Medicaments): void {
    this.router.navigate(['/dashboard/medicaments/ajustement-stock'], {
      queryParams: { medicamentId: medoc.id }
    });
  }

  async toggleStatus(medoc: Medicaments): Promise<void> {
    if (!medoc.id || !this.canToggleStatus()) return;
    const actif = isMedicamentActif(medoc);
    await this.realMedicament.setMedicamentActive(medoc.id, !actif);
    this.loadMedicaments();
  }

  exporter(): void {
    exportToCsv(
      'medicaments-ukag.csv',
      ['Nom', 'Catégorie', 'Quantité', 'Seuil', 'Expiration', 'Statut'],
      this.filteredData.map(m => [
        m.nom_commercial || '',
        m.categorie || '',
        String(m.quantite_dispo ?? 0),
        String(m.seuil_minimum ?? 0),
        m.date_peremption || '',
        this.getStatutLabel(m)
      ])
    );
  }
}
