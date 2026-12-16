import { Component, OnInit } from '@angular/core';
import { first } from 'rxjs';
import { canManageMedicaments } from 'src/app/constants/role-permissions';
import { HistoApprovisionnement } from 'src/app/models/medicaments/histo-approvisionnement';
import { Medicaments } from 'src/app/models/medicaments/medicaments';
import { AuthService } from 'src/app/services/auth/auth.service';
import { HistoApprovisionnementsService } from 'src/app/services/histo-approvisionnements/histo-approvisionnements.service';
import { MedicamentsService } from 'src/app/services/medicaments/medicaments.service';
import { exportToCsv } from 'src/app/utils/export.util';

@Component({
  selector: 'app-histo-medicament',
  templateUrl: './histo-medicament.component.html',
  styleUrls: ['./histo-medicament.component.scss']
})
export class HistoMedicamentComponent implements OnInit {
  allData: HistoApprovisionnement[] = [];
  filteredData: HistoApprovisionnement[] = [];
  medicaments: Medicaments[] = [];

  filtreMedicament = '';
  filtreType = '';
  filtreUtilisateur = '';
  filtreDateDebut = '';
  filtreDateFin = '';
  role: string | null = null;
  readonly canManageMedicaments = canManageMedicaments;

  constructor(
    private histoService: HistoApprovisionnementsService,
    private medicamentsService: MedicamentsService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.authService.getUserRole().pipe(first()).subscribe(role => this.role = role);
    this.histoService.getHistoApprovisionnement().subscribe(data => {
      this.allData = data;
      this.applyFilters();
    });
    this.medicamentsService.getAllMedicaments().subscribe(list => {
      this.medicaments = list;
    });
  }

  applyFilters(): void {
    this.filteredData = this.allData.filter(h => {
      const nomMed = (h.nom_medicament || this.extractMedicament(h.texte_sur_action || '')).toLowerCase();
      const matchMed = !this.filtreMedicament || nomMed.includes(this.filtreMedicament.toLowerCase());
      const matchType = !this.filtreType || (h.type_action || '').toLowerCase().includes(this.filtreType.toLowerCase());
      const matchUser = !this.filtreUtilisateur ||
        (h.nom_utilisateur || '').toLowerCase().includes(this.filtreUtilisateur.toLowerCase());
      const date = h.date_action ? h.date_action.substring(0, 10) : '';
      const matchDebut = !this.filtreDateDebut || date >= this.filtreDateDebut;
      const matchFin = !this.filtreDateFin || date <= this.filtreDateFin;
      return matchMed && matchType && matchUser && matchDebut && matchFin;
    });
  }

  extractMedicament(texte: string): string {
    const m = texte.match(/produit\s+([^,]+)/i);
    return m ? m[1] : texte;
  }

  getMedicamentName(h: HistoApprovisionnement): string {
    return h.nom_medicament || this.extractMedicament(h.texte_sur_action || '—');
  }

  exporter(): void {
    exportToCsv(
      'historique-stock-ukag.csv',
      ['Date', 'Médicament', 'Type', 'Quantité', 'Note', 'Utilisateur'],
      this.filteredData.map(h => [
        h.date_action ? new Date(h.date_action).toLocaleString('fr-FR') : '',
        this.getMedicamentName(h),
        h.type_action || '',
        String(h.quantite ?? ''),
        h.texte_sur_action || '',
        h.nom_utilisateur || ''
      ])
    );
  }
}
