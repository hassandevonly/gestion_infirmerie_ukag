import { Component, OnInit } from '@angular/core';
import { HistoApprovisionnement } from 'src/app/models/medicaments/histo-approvisionnement';
import { isMedicamentActif, Medicaments } from 'src/app/models/medicaments/medicaments';
import { SEUIL_STOCK_MINIMUM } from 'src/app/models/medicaments/stock.constants';
import { HistoApprovisionnementsService } from 'src/app/services/histo-approvisionnements/histo-approvisionnements.service';
import { MedicamentsService } from 'src/app/services/medicaments/medicaments.service';
import { exportToCsv } from 'src/app/utils/export.util';

@Component({
  selector: 'app-rapport-medicaments',
  templateUrl: './rapport-medicaments.component.html',
  styleUrls: ['./rapport-medicaments.component.scss']
})
export class RapportMedicamentsComponent implements OnInit {
  loading = true;
  activeTab: 'inventaire' | 'mouvements' = 'inventaire';

  allMedicaments: Medicaments[] = [];
  filteredMedicaments: Medicaments[] = [];
  allMouvements: HistoApprovisionnement[] = [];
  filteredMouvements: HistoApprovisionnement[] = [];

  filtreMedoc = '';
  filtreStatut = 'actifs';
  filtreMouvementMedoc = '';
  filtreTypeMouvement = '';
  filtreDateDebut = '';
  filtreDateFin = '';

  totalActifs = 0;
  stockFaible = 0;
  ruptures = 0;
  totalMouvements = 0;
  nbApprovisionnements = 0;
  nbReapprovisionnements = 0;
  nbEntrees = 0;
  nbSorties = 0;
  qtyEntrees = 0;
  qtySorties = 0;

  readonly seuilMinimum = SEUIL_STOCK_MINIMUM;

  constructor(
    private medicamentsService: MedicamentsService,
    private histoService: HistoApprovisionnementsService
  ) {}

  ngOnInit(): void {
    this.medicamentsService.getAllMedicaments().subscribe({
      next: data => {
        this.allMedicaments = data.sort((a, b) =>
          (a.nom_commercial || '').localeCompare(b.nom_commercial || '')
        );
        this.applyInventaireFilters();
      }
    });

    this.histoService.getHistoApprovisionnement().subscribe({
      next: data => {
        this.allMouvements = data;
        this.applyMouvementFilters();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  applyInventaireFilters(): void {
    const term = this.filtreMedoc.toLowerCase();
    this.filteredMedicaments = this.allMedicaments.filter(m => {
      const matchSearch =
        (m.nom_commercial?.toLowerCase().includes(term) || '') ||
        (m.categorie ?? '').toLowerCase().includes(term);
      const actif = isMedicamentActif(m);
      const matchStatut =
        this.filtreStatut === 'tous' ||
        (this.filtreStatut === 'actifs' && actif) ||
        (this.filtreStatut === 'inactifs' && !actif);
      return matchSearch && matchStatut;
    });

    const actifs = this.filteredMedicaments.filter(isMedicamentActif);
    this.totalActifs = actifs.length;
    this.stockFaible = actifs.filter(m => {
      const q = m.quantite_dispo ?? 0;
      return q > 0 && q <= SEUIL_STOCK_MINIMUM;
    }).length;
    this.ruptures = actifs.filter(m => (m.quantite_dispo ?? 0) <= 0).length;
  }

  applyMouvementFilters(): void {
    this.filteredMouvements = this.allMouvements.filter(h => {
      const nom = this.getMedicamentName(h).toLowerCase();
      const matchMed = !this.filtreMouvementMedoc ||
        nom.includes(this.filtreMouvementMedoc.toLowerCase());
      const matchType = !this.filtreTypeMouvement ||
        (h.type_action || '').toLowerCase().includes(this.filtreTypeMouvement.toLowerCase());
      const date = (h.date_action || '').substring(0, 10);
      const matchDebut = !this.filtreDateDebut || date >= this.filtreDateDebut;
      const matchFin = !this.filtreDateFin || date <= this.filtreDateFin;
      return matchMed && matchType && matchDebut && matchFin;
    });

    this.totalMouvements = this.filteredMouvements.length;
    this.nbApprovisionnements = this.filteredMouvements.filter(h => {
      const t = (h.type_action || '').toLowerCase();
      return t.includes('approvisionnement') && !t.includes('re-appro') && !t.includes('réappro');
    }).length;
    this.nbReapprovisionnements = this.filteredMouvements.filter(h => {
      const t = (h.type_action || '').toLowerCase();
      return t.includes('re-appro') || t.includes('réappro');
    }).length;
    this.nbEntrees = this.filteredMouvements.filter(h => {
      const t = (h.type_action || '').toLowerCase();
      return t === 'entrée' || t === 'entree';
    }).length;
    this.nbSorties = this.filteredMouvements.filter(h => this.isType(h.type_action, 'sortie')).length;

    this.qtyEntrees = this.filteredMouvements
      .filter(h => this.isEntree(h.type_action))
      .reduce((s, h) => s + (h.quantite ?? 0), 0);
    this.qtySorties = this.filteredMouvements
      .filter(h => this.isType(h.type_action, 'sortie'))
      .reduce((s, h) => s + (h.quantite ?? 0), 0);
  }

  private isType(type: string | undefined, keyword: string): boolean {
    return (type || '').toLowerCase().includes(keyword.toLowerCase());
  }

  private isEntree(type: string | undefined): boolean {
    const t = (type || '').toLowerCase();
    return t.includes('entrée') || t.includes('entree') ||
      t.includes('approvisionnement') || t.includes('réappro') || t.includes('re-appro');
  }

  getMedicamentName(h: HistoApprovisionnement): string {
    if (h.nom_medicament) return h.nom_medicament;
    const m = (h.texte_sur_action || '').match(/produit\s+([^,]+)/i);
    return m ? m[1] : (h.texte_sur_action || '—');
  }

  getStatutStock(m: Medicaments): string {
    const q = m.quantite_dispo ?? 0;
    if (!isMedicamentActif(m)) return 'Inactif';
    if (q <= 0) return 'Rupture';
    if (q <= SEUIL_STOCK_MINIMUM) return 'Stock faible';
    return 'OK';
  }

  exporterInventaire(): void {
    exportToCsv(
      `rapport-inventaire-${new Date().toISOString().substring(0, 10)}.csv`,
      ['Nom', 'Catégorie', 'Forme', 'Quantité', 'Seuil', 'Expiration', 'Statut stock', 'Actif'],
      this.filteredMedicaments.map(m => [
        m.nom_commercial || '',
        m.categorie || '',
        m.forme || '',
        String(m.quantite_dispo ?? 0),
        String(m.seuil_minimum ?? SEUIL_STOCK_MINIMUM),
        m.date_peremption || '',
        this.getStatutStock(m),
        isMedicamentActif(m) ? 'Oui' : 'Non'
      ])
    );
  }

  exporterMouvements(): void {
    exportToCsv(
      `rapport-mouvements-stock-${new Date().toISOString().substring(0, 10)}.csv`,
      ['Date', 'Médicament', 'Type', 'Quantité', 'Note', 'Utilisateur'],
      this.filteredMouvements.map(h => [
        h.date_action ? new Date(h.date_action).toLocaleString('fr-FR') : '',
        this.getMedicamentName(h),
        h.type_action || '',
        String(h.quantite ?? ''),
        h.texte_sur_action || '',
        h.nom_utilisateur || ''
      ])
    );
  }

  reinitialiserInventaire(): void {
    this.filtreMedoc = '';
    this.filtreStatut = 'actifs';
    this.applyInventaireFilters();
  }

  reinitialiserMouvements(): void {
    this.filtreMouvementMedoc = '';
    this.filtreTypeMouvement = '';
    this.filtreDateDebut = '';
    this.filtreDateFin = '';
    this.applyMouvementFilters();
  }
}
