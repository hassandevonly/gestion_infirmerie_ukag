import { Component, OnInit } from '@angular/core';
import { first } from 'rxjs';
import { Consultations } from 'src/app/models/consultations/consultations';
import { parsePrescription } from 'src/app/models/consultations/prescription-line';
import { HistoApprovisionnement } from 'src/app/models/medicaments/histo-approvisionnement';
import { AuthService } from 'src/app/services/auth/auth.service';
import { ConsultationService } from 'src/app/services/consultation/realtime/consultation.service';
import { HistoApprovisionnementsService } from 'src/app/services/histo-approvisionnements/histo-approvisionnements.service';
import { exportToCsv } from 'src/app/utils/export.util';

export interface ReportKpi {
  label: string;
  value: string | number;
  sub: string;
  icon: string;
  iconClass: string;
  trend?: string;
  trendUp?: boolean;
}

export interface MonthPoint {
  key: string;
  label: string;
  consultations: number;
  patients: number;
}

export interface MotifRow {
  label: string;
  count: number;
  percent: number;
}

export interface DoctorRow {
  name: string;
  initials: string;
  count: number;
  percent: number;
}

export interface MedocBar {
  label: string;
  value: number;
  heightPercent: number;
}

export interface MonthlyRow {
  label: string;
  consultations: number;
  patients: number;
  avgPerDay: number;
  growth: number | null;
}

@Component({
  selector: 'app-rapports-analyses',
  templateUrl: './rapports-analyses.component.html',
  styleUrls: ['./rapports-analyses.component.scss']
})
export class RapportsAnalysesComponent implements OnInit {
  loading = true;
  role: string | null = null;
  periode: 'all' | 'year' | '3m' | '6m' | '12m' | 'custom' = 'all';
  filtreDateDebut = '';
  filtreDateFin = '';

  private allConsultations: Consultations[] = [];
  private allHisto: HistoApprovisionnement[] = [];

  kpis: ReportKpi[] = [];
  monthPoints: MonthPoint[] = [];
  motifRows: MotifRow[] = [];
  doctorRows: DoctorRow[] = [];
  medocBars: MedocBar[] = [];
  monthlyRows: MonthlyRow[] = [];

  lineConsultPoints = '';
  linePatientsPoints = '';
  periodLabel = '';
  totalConsultations = 0;
  totalConsultationsBase = 0;
  totalDoctorsConsultations = 0;

  readonly monthLabels = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

  constructor(
    private authService: AuthService,
    private consultService: ConsultationService,
    private histoService: HistoApprovisionnementsService
  ) {}

  ngOnInit(): void {
    this.authService.getUserRole().pipe(first()).subscribe(role => {
      this.role = role;
      this.loadData();
    });
  }

  get canViewConsultations(): boolean {
    return this.role === 'Medecin' || this.role === 'Admin' || this.role === 'Gestionnaire';
  }

  get canViewMedicaments(): boolean {
    return this.role === 'Admin' || this.role === 'Gestionnaire' || this.role === 'Logistique';
  }

  onPeriodeChange(): void {
    if (this.periode !== 'custom') {
      this.filtreDateDebut = '';
      this.filtreDateFin = '';
    }
    this.computeReport();
  }

  onDatesChange(): void {
    if (this.filtreDateDebut || this.filtreDateFin) {
      this.periode = 'custom';
    }
    this.computeReport();
  }

  reinitialiserFiltres(): void {
    this.periode = 'all';
    this.filtreDateDebut = '';
    this.filtreDateFin = '';
    this.computeReport();
  }

  private consultDate(c: Consultations): string {
    return (c.dateConsultation || '').substring(0, 10);
  }

  private consultMonth(c: Consultations): string {
    return (c.dateConsultation || '').substring(0, 7);
  }

  private loadData(): void {
    let pending = 0;
    if (this.canViewConsultations) pending++;
    if (this.canViewMedicaments) pending++;

    if (pending === 0) {
      this.computeReport();
      this.loading = false;
      return;
    }

    const done = () => {
      pending--;
      if (pending <= 0) {
        this.computeReport();
        this.loading = false;
      }
    };

    if (this.canViewConsultations) {
      this.consultService.getAllConsultations().subscribe({
        next: data => {
          this.allConsultations = data;
          done();
        },
        error: () => done()
      });
    }

    if (this.canViewMedicaments) {
      this.histoService.getHistoApprovisionnement().subscribe({
        next: data => {
          this.allHisto = data;
          done();
        },
        error: () => done()
      });
    }
  }

  private getPeriodMonths(periodConsults: Consultations[]): { key: string; label: string; date: Date }[] {
    if (this.periode === 'all' || this.periode === 'custom') {
      const keys = new Set<string>();
      periodConsults.forEach(c => {
        const m = this.consultMonth(c);
        if (m.length >= 7) keys.add(m);
      });
      if (!keys.size && this.periode === 'all') {
        return this.getRollingMonths(6);
      }
      return [...keys].sort().map(key => {
        const [y, mo] = key.split('-').map(Number);
        const d = new Date(y, mo - 1, 1);
        return {
          key,
          label: `${this.monthLabels[d.getMonth()]} ${y}`,
          date: d
        };
      });
    }

    if (this.periode === 'year') {
      const y = new Date().getFullYear();
      return Array.from({ length: 12 }, (_, i) => {
        const d = new Date(y, i, 1);
        return {
          key: d.toISOString().substring(0, 7),
          label: this.monthLabels[i],
          date: d
        };
      });
    }

    const count = this.periode === '12m' ? 12 : this.periode === '3m' ? 3 : 6;
    return this.getRollingMonths(count);
  }

  private getRollingMonths(count: number): { key: string; label: string; date: Date }[] {
    const now = new Date();
    const months: { key: string; label: string; date: Date }[] = [];
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: d.toISOString().substring(0, 7),
        label: `${this.monthLabels[d.getMonth()]} ${d.getFullYear()}`,
        date: d
      });
    }
    return months;
  }

  private filterConsultationsByPeriod(data: Consultations[]): Consultations[] {
    this.totalConsultationsBase = data.length;

    if (this.periode === 'all') {
      return [...data];
    }

    if (this.periode === 'custom' || this.filtreDateDebut || this.filtreDateFin) {
      return data.filter(c => {
        const d = this.consultDate(c);
        if (!d) return false;
        if (this.filtreDateDebut && d < this.filtreDateDebut) return false;
        if (this.filtreDateFin && d > this.filtreDateFin) return false;
        return true;
      });
    }

    if (this.periode === 'year') {
      const y = String(new Date().getFullYear());
      return data.filter(c => (c.dateConsultation || '').startsWith(y));
    }

    const months = this.getRollingMonths(
      this.periode === '12m' ? 12 : this.periode === '3m' ? 3 : 6
    );
    if (!months.length) return data;
    const start = months[0].key;
    const end = months[months.length - 1].key;
    return data.filter(c => {
      const d = this.consultMonth(c);
      return d >= start && d <= end;
    });
  }

  private buildPeriodLabel(months: { key: string; label: string; date: Date }[], periodConsults: Consultations[]): void {
    if (this.periode === 'all') {
      this.periodLabel = periodConsults.length
        ? `Toutes les données (${this.totalConsultationsBase} en base)`
        : 'Aucune consultation';
      return;
    }
    if (this.periode === 'custom' || this.filtreDateDebut || this.filtreDateFin) {
      const deb = this.filtreDateDebut || '…';
      const fin = this.filtreDateFin || '…';
      this.periodLabel = `Du ${deb} au ${fin}`;
      return;
    }
    if (this.periode === 'year') {
      this.periodLabel = `Année ${new Date().getFullYear()}`;
      return;
    }
    if (months.length) {
      const first = months[0];
      const last = months[months.length - 1];
      this.periodLabel = `${first.label} – ${last.label}`;
    }
  }

  private patientKey(c: Consultations): string {
    return (c.matricule || `${c.nom}_${c.prenom}`).toLowerCase().trim();
  }

  private computeReport(): void {
    const periodConsults = this.filterConsultationsByPeriod(this.allConsultations);
    const months = this.getPeriodMonths(periodConsults);
    const monthCount = months.length || 1;

    this.buildPeriodLabel(months, periodConsults);

    this.totalConsultations = periodConsults.length;
    const uniquePatients = new Set(periodConsults.map(c => this.patientKey(c))).size;
    const avgPerMonth = Math.round(this.totalConsultations / monthCount);

    const uniqueKeysByMonth = months.map(m => {
      const inMonth = periodConsults.filter(c => this.consultMonth(c) === m.key);
      return new Set(inMonth.map(c => this.patientKey(c))).size;
    });

    const half = Math.floor(months.length / 2);
    const firstHalf = periodConsults.filter(c => {
      const k = this.consultMonth(c);
      return months.slice(0, half).some(m => m.key === k);
    }).length;
    const secondHalf = this.totalConsultations - firstHalf;
    const evolution = firstHalf > 0
      ? Math.round(((secondHalf - firstHalf) / firstHalf) * 100)
      : 0;

    const withPrescription = periodConsults.filter(c => {
      const t = c.traitement;
      if (!t) return false;
      if (Array.isArray(t)) return t.length > 0 && !t.includes('Aucune prescription');
      return String(t) !== 'Aucune prescription' && String(t).trim() !== '';
    }).length;
    const tauxPrescription = this.totalConsultations
      ? Math.round((withPrescription / this.totalConsultations) * 100)
      : 0;

    this.kpis = [];
    if (this.canViewConsultations) {
      this.kpis = [
        {
          label: 'Consultations totales',
          value: this.totalConsultations,
          sub: this.periodLabel,
          icon: 'fas fa-heartbeat',
          iconClass: 'kpi-icon--navy',
          trend: evolution >= 0 ? `+${evolution}%` : `${evolution}%`,
          trendUp: evolution >= 0
        },
        {
          label: 'Patients uniques',
          value: uniquePatients,
          sub: 'Cette période',
          icon: 'fas fa-users',
          iconClass: 'kpi-icon--green',
          trendUp: true
        },
        {
          label: 'Moyenne par mois',
          value: avgPerMonth,
          sub: this.periode === 'all'
            ? `${monthCount} mois avec activité`
            : `${monthCount} mois analysés`,
          icon: 'fas fa-calendar-alt',
          iconClass: 'kpi-icon--gold'
        },
        {
          label: 'Taux de prescription',
          value: `${tauxPrescription}%`,
          sub: 'Consultations avec traitement',
          icon: 'fas fa-chart-line',
          iconClass: 'kpi-icon--green',
          trend: evolution >= 0 ? `+${Math.abs(evolution)}%` : `-${Math.abs(evolution)}%`,
          trendUp: evolution >= 0
        }
      ];
    } else {
      const sorties = this.allHisto.filter(h =>
        (h.type_action || '').toLowerCase().includes('sortie')
      ).length;
      const entrees = this.allHisto.filter(h => {
        const t = (h.type_action || '').toLowerCase();
        return t.includes('entrée') || t.includes('entree') || t.includes('approvisionnement');
      }).length;
      this.kpis = [
        {
          label: 'Mouvements de stock',
          value: this.allHisto.length,
          sub: this.periodLabel || 'Historique complet',
          icon: 'fas fa-exchange-alt',
          iconClass: 'kpi-icon--navy'
        },
        {
          label: 'Entrées / approvisionnements',
          value: entrees,
          sub: 'Total enregistré',
          icon: 'fas fa-arrow-down',
          iconClass: 'kpi-icon--green'
        },
        {
          label: 'Sorties',
          value: sorties,
          sub: 'Consommation infirmerie',
          icon: 'fas fa-arrow-up',
          iconClass: 'kpi-icon--gold'
        },
        {
          label: 'Réapprovisionnements',
          value: this.allHisto.filter(h => (h.type_action || '').toLowerCase().includes('re-appro')).length,
          sub: 'Opérations enregistrées',
          icon: 'fas fa-boxes',
          iconClass: 'kpi-icon--green'
        }
      ];
    }

    this.monthPoints = months.map((m, i) => ({
      key: m.key,
      label: m.label.includes(' ') ? m.label.split(' ')[0] : m.label,
      consultations: periodConsults.filter(c => this.consultMonth(c) === m.key).length,
      patients: uniqueKeysByMonth[i]
    }));

    this.buildLineCharts();

    const motifCounts = new Map<string, number>();
    periodConsults.forEach(c => {
      const motif = (c.motif || c.diagnostic || 'Autre').trim();
      motifCounts.set(motif, (motifCounts.get(motif) || 0) + 1);
    });
    const motifTotal = periodConsults.length || 1;
    this.motifRows = [...motifCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, count]) => ({
        label,
        count,
        percent: Math.round((count / motifTotal) * 100)
      }));

    const doctorCounts = new Map<string, number>();
    periodConsults.forEach(c => {
      const name = (c.praticien || 'Non renseigné').trim();
      doctorCounts.set(name, (doctorCounts.get(name) || 0) + 1);
    });
    this.totalDoctorsConsultations = periodConsults.length;
    this.doctorRows = [...doctorCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        initials: name.split(' ').map(p => p[0]).join('').substring(0, 2).toUpperCase(),
        count,
        percent: this.totalDoctorsConsultations
          ? Math.round((count / this.totalDoctorsConsultations) * 100)
          : 0
      }));

    this.buildMedocBars(periodConsults);
    this.buildMonthlyTable(months, periodConsults);
  }

  private buildLineCharts(): void {
    const max = Math.max(
      ...this.monthPoints.map(p => Math.max(p.consultations, p.patients)),
      1
    );
    const w = 100;
    const h = 40;
    const step = w / Math.max(this.monthPoints.length - 1, 1);

    const toPoints = (values: number[]) =>
      values.map((v, i) => {
        const x = i * step;
        const y = h - (v / max) * h;
        return `${x},${y}`;
      }).join(' ');

    this.lineConsultPoints = toPoints(this.monthPoints.map(p => p.consultations));
    this.linePatientsPoints = toPoints(this.monthPoints.map(p => p.patients));
  }

  private buildMedocBars(consults: Consultations[]): void {
    const counts = new Map<string, number>();

    consults.forEach(c => {
      parsePrescription(c.traitement, c.quantite).forEach(ligne => {
        const name = ligne.medicament?.trim();
        if (!name || name === 'Aucune prescription') {
          return;
        }
        const qty = ligne.quantite > 0 ? ligne.quantite : 1;
        counts.set(name, (counts.get(name) || 0) + qty);
      });
    });

    this.allHisto
      .filter(h => (h.type_action || '').toLowerCase().includes('sortie'))
      .forEach(h => {
        const name = h.nom_medicament || 'Autre';
        counts.set(name, (counts.get(name) || 0) + (h.quantite ?? 1));
      });

    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const max = sorted[0]?.[1] || 1;
    this.medocBars = sorted.map(([label, value]) => ({
      label,
      value,
      heightPercent: Math.round((value / max) * 100)
    }));
  }

  private buildMonthlyTable(
    months: { key: string; label: string; date: Date }[],
    consults: Consultations[]
  ): void {
    this.monthlyRows = months.map((m, i) => {
      const inMonth = consults.filter(c => this.consultMonth(c) === m.key);
      const patients = new Set(inMonth.map(c => this.patientKey(c))).size;
      const daysInMonth = new Date(m.date.getFullYear(), m.date.getMonth() + 1, 0).getDate();
      const prev = i > 0
        ? consults.filter(c => this.consultMonth(c) === months[i - 1].key).length
        : null;
      const growth = prev !== null && prev > 0
        ? Math.round(((inMonth.length - prev) / prev) * 100)
        : null;

      return {
        label: m.label,
        consultations: inMonth.length,
        patients,
        avgPerDay: daysInMonth ? Math.max(1, Math.round(inMonth.length / daysInMonth)) : 0,
        growth
      };
    });
  }

  exporter(): void {
    const rows: string[][] = [];

    if (this.canViewConsultations) {
      rows.push(['=== KPIs ===', '']);
      this.kpis.forEach(k => rows.push([k.label, String(k.value), k.sub]));
      rows.push(['']);
      rows.push(['=== Statistiques mensuelles ===']);
      rows.push(['Mois', 'Consultations', 'Patients uniques', 'Moy./jour', 'Croissance %']);
      this.monthlyRows.forEach(r => rows.push([
        r.label,
        String(r.consultations),
        String(r.patients),
        String(r.avgPerDay),
        r.growth !== null ? String(r.growth) : '—'
      ]));
      rows.push(['']);
      rows.push(['=== Diagnostics ===']);
      this.motifRows.forEach(m => rows.push([m.label, String(m.count), `${m.percent}%`]));
      rows.push(['']);
      rows.push(['=== Par praticien ===']);
      this.doctorRows.forEach(d => rows.push([d.name, String(d.count), `${d.percent}%`]));
    }

    if (this.medocBars.length) {
      rows.push(['']);
      rows.push(['=== Consommation médicaments ===']);
      this.medocBars.forEach(b => rows.push([b.label, String(b.value)]));
    }

    exportToCsv(
      `rapport-global-ukag-${new Date().toISOString().substring(0, 10)}.csv`,
      ['Colonne 1', 'Colonne 2', 'Colonne 3'],
      rows.map(r => [r[0] || '', r[1] || '', r[2] || ''])
    );
  }
}
