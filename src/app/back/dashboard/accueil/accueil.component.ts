import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { first } from 'rxjs';
import { Consultations } from 'src/app/models/consultations/consultations';
import { HistoApprovisionnement } from 'src/app/models/medicaments/histo-approvisionnement';
import { isMedicamentActif } from 'src/app/models/medicaments/medicaments';
import { SEUIL_STOCK_MINIMUM } from 'src/app/models/medicaments/stock.constants';
import { AuthService } from 'src/app/services/auth/auth.service';
import { ConsultationService } from 'src/app/services/consultation/realtime/consultation.service';
import { HistoApprovisionnementsService } from 'src/app/services/histo-approvisionnements/histo-approvisionnements.service';
import { MedicamentsService } from 'src/app/services/medicaments/medicaments.service';

export interface DashboardKpi {
  label: string;
  value: number;
  trend?: string;
  trendUp?: boolean;
  icon: string;
  iconClass: string;
}

export interface TrendPoint {
  label: string;
  value: number;
}

export interface DiagnosticSlice {
  label: string;
  count: number;
  percent: number;
  color: string;
}

export interface StockAlertItem {
  nom: string;
  qty: number;
  reference: number;
  barPercent: number;
  badge: string;
  badgeClass: string;
}

@Component({
  selector: 'app-accueil',
  templateUrl: './accueil.component.html',
  styleUrls: ['./accueil.component.scss']
})
export class AccueilComponent implements OnInit {
  role: string | null = null;
  nom_complet = '';

  consultationsJour = 0;
  consultationsMois = 0;
  consultationsMoisPrecedent = 0;
  medocsStockFaible = 0;
  medocsRupture = 0;
  totalMedoc = 0;
  totalHisto = 0;

  consultationTrends: TrendPoint[] = [];
  diagnosticStats: DiagnosticSlice[] = [];
  donutGradient = '';
  stockAlerts: StockAlertItem[] = [];
  consultationsRecentes: Consultations[] = [];
  derniersMouvements: HistoApprovisionnement[] = [];
  kpis: DashboardKpi[] = [];

  lineChartPoints = '';
  lineChartArea = '';
  private consultationsLoaded = false;

  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private realConsult: ConsultationService,
    private realMedicament: MedicamentsService,
    private histoService: HistoApprovisionnementsService
  ) {}

  ngOnInit(): void {
    const user = this.route.snapshot.data['user'];
    if (user?.uid) {
      this.authService.getFilteredUserById(user.uid)?.subscribe(data => {
        if (data) {
          this.nom_complet = `${data.prenom || ''} ${data.nom || ''}`.trim();
        }
      });
    }

    this.loadMedicaments();
    this.loadHistorique();
    this.authService.getUserRole().pipe(first()).subscribe(role => {
      this.role = role;
      if (role !== 'Logistique') {
        this.loadConsultations();
      } else {
        this.refreshKpis();
      }
    });
  }

  private loadConsultations(): void {
    this.realConsult.getAllConsultations().subscribe({
      next: data => {
        const today = new Date().toISOString().substring(0, 10);
        const month = today.substring(0, 7);
        const prevMonthDate = new Date();
        prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
        const prevMonth = prevMonthDate.toISOString().substring(0, 7);

        this.consultationsJour = data.filter(c => (c.dateConsultation || '').startsWith(today)).length;
        this.consultationsMois = data.filter(c => (c.dateConsultation || '').startsWith(month)).length;
        this.consultationsMoisPrecedent = data.filter(c => (c.dateConsultation || '').startsWith(prevMonth)).length;

        this.consultationsRecentes = [...data]
          .filter(c => (c.dateConsultation || '').startsWith(today))
          .sort((a, b) => (b.dateConsultation || '').localeCompare(a.dateConsultation || ''))
          .slice(0, 5);

        if (!this.consultationsRecentes.length) {
          this.consultationsRecentes = [...data]
            .sort((a, b) => (b.dateConsultation || '').localeCompare(a.dateConsultation || ''))
            .slice(0, 5);
        }

        this.consultationTrends = this.buildMonthlyTrends(data);
        this.buildLineChart();
        this.diagnosticStats = this.buildDiagnostics(data);
        this.buildDonutGradient();
        this.consultationsLoaded = true;
        this.refreshKpis();
      }
    });
  }

  private loadMedicaments(): void {
    this.realMedicament.getAllMedicaments().subscribe({
      next: data => {
        const actifs = data.filter(isMedicamentActif);
        this.totalMedoc = actifs.length;
        this.medocsRupture = actifs.filter(m => (m.quantite_dispo ?? 0) <= 0).length;
        this.medocsStockFaible = actifs.filter(m => {
          const q = m.quantite_dispo ?? 0;
          return q > 0 && q <= SEUIL_STOCK_MINIMUM;
        }).length;

        this.stockAlerts = actifs
          .filter(m => {
            const q = m.quantite_dispo ?? 0;
            return q <= SEUIL_STOCK_MINIMUM;
          })
          .map(m => {
            const qty = m.quantite_dispo ?? 0;
            const ref = Math.max(SEUIL_STOCK_MINIMUM * 4, 20);
            return {
              nom: m.nom_commercial || 'Médicament',
              qty,
              reference: ref,
              barPercent: Math.min(100, Math.round((qty / ref) * 100)),
              badge: qty <= 0 ? 'Rupture' : 'Faible',
              badgeClass: qty <= 0 ? 'badge-danger' : 'badge-warning'
            };
          })
          .slice(0, 6);

        this.refreshKpis();
      }
    });
  }

  private loadHistorique(): void {
    this.histoService.getHistoApprovisionnement().subscribe(data => {
      this.totalHisto = data.length;
      this.derniersMouvements = data.slice(0, 5);
      this.refreshKpis();
    });
  }

  private refreshKpis(): void {
    if (this.role === 'Logistique') {
      this.buildLogistiqueKpis();
    } else if (this.consultationsLoaded) {
      this.buildMedicalKpis();
    }
  }

  private buildMedicalKpis(): void {
    const diffMois = this.consultationsMois - this.consultationsMoisPrecedent;
    this.kpis = [
      {
        label: 'Consultations du jour',
        value: this.consultationsJour,
        trend: this.consultationsJour > 0 ? `+${this.consultationsJour}` : '0',
        trendUp: true,
        icon: 'fas fa-user-md',
        iconClass: 'kpi-icon--purple'
      },
      {
        label: 'Consultations mensuelles',
        value: this.consultationsMois,
        trend: `${diffMois >= 0 ? '+' : ''}${diffMois}`,
        trendUp: diffMois >= 0,
        icon: 'fas fa-heartbeat',
        iconClass: 'kpi-icon--green'
      },
      {
        label: 'Articles en stock faible',
        value: this.medocsStockFaible + this.medocsRupture,
        trend: `${this.medocsRupture} rupture(s)`,
        trendUp: this.medocsRupture === 0,
        icon: 'fas fa-exclamation-triangle',
        iconClass: this.medocsRupture === 0 ? 'kpi-icon--green' : 'kpi-icon--red'
      },
      {
        label: 'Consultations aujourd\'hui',
        value: this.consultationsJour,
        trend: 'Activité du jour',
        trendUp: true,
        icon: 'fas fa-calendar-check',
        iconClass: 'kpi-icon--blue'
      }
    ];
  }

  private buildLogistiqueKpis(): void {
    this.kpis = [
      {
        label: 'Médicaments actifs',
        value: this.totalMedoc,
        icon: 'fas fa-pills',
        iconClass: 'kpi-icon--purple'
      },
      {
        label: 'Stock faible',
        value: this.medocsStockFaible,
        trend: 'Seuil : 5',
        trendUp: false,
        icon: 'fas fa-exclamation-triangle',
        iconClass: 'kpi-icon--red'
      },
      {
        label: 'Ruptures',
        value: this.medocsRupture,
        icon: 'fas fa-times-circle',
        iconClass: 'kpi-icon--orange'
      },
      {
        label: 'Mouvements de stock',
        value: this.totalHisto,
        icon: 'fas fa-exchange-alt',
        iconClass: 'kpi-icon--blue'
      }
    ];
  }

  private buildMonthlyTrends(data: Consultations[]): TrendPoint[] {
    const labels = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    const now = new Date();
    const points: TrendPoint[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toISOString().substring(0, 7);
      points.push({
        label: labels[d.getMonth()],
        value: data.filter(c => (c.dateConsultation || '').startsWith(key)).length
      });
    }
    return points;
  }

  private buildLineChart(): void {
    const max = Math.max(...this.consultationTrends.map(p => p.value), 1);
    const w = 100;
    const h = 40;
    const step = w / Math.max(this.consultationTrends.length - 1, 1);
    const coords = this.consultationTrends.map((p, i) => {
      const x = i * step;
      const y = h - (p.value / max) * h;
      return `${x},${y}`;
    });
    this.lineChartPoints = coords.join(' ');
    this.lineChartArea = `0,${h} ${this.lineChartPoints} ${w},${h}`;
  }

  private buildDiagnostics(data: Consultations[]): DiagnosticSlice[] {
    const colors = ['#5BAA59', '#B7B454', '#984D39', '#13274F', '#4C4441'];
    const counts = new Map<string, number>();
    data.forEach(c => {
      const motif = (c.motif || 'Autre').trim();
      counts.set(motif, (counts.get(motif) || 0) + 1);
    });
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const total = sorted.reduce((s, [, c]) => s + c, 0) || 1;
    return sorted.map(([label, count], i) => ({
      label,
      count,
      percent: Math.round((count / total) * 100),
      color: colors[i % colors.length]
    }));
  }

  private buildDonutGradient(): void {
    if (!this.diagnosticStats.length) {
      this.donutGradient = 'conic-gradient(#e2e8f0 0deg 360deg)';
      return;
    }
    let acc = 0;
    const parts = this.diagnosticStats.map(s => {
      const start = acc;
      acc += s.percent * 3.6;
      return `${s.color} ${start}deg ${acc}deg`;
    });
    this.donutGradient = `conic-gradient(${parts.join(', ')})`;
  }

  get isLogistique(): boolean {
    return this.role === 'Logistique';
  }

  goToConsultations(): void {
    this.router.navigate(['/dashboard/consultation/all-consultation']);
  }

  goToMedicaments(): void {
    this.router.navigate(['/dashboard/medicaments/list-medicament']);
  }

  goToAjustement(): void {
    this.router.navigate(['/dashboard/medicaments/ajustement-stock']);
  }

  goToHisto(): void {
    this.router.navigate(['/dashboard/medicaments/histo-approvisionnement']);
  }

  goToNewConsultation(): void {
    this.router.navigate(['/dashboard/consultation/new-consultation']);
  }
}
