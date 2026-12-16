import { Component, OnInit } from '@angular/core';
import { Consultations } from 'src/app/models/consultations/consultations';
import { ConsultationService } from 'src/app/services/consultation/realtime/consultation.service';
import { exportConsultationsExcel } from 'src/app/utils/consultation-export.util';

interface MotifStat {
  label: string;
  count: number;
  percent: number;
}

@Component({
  selector: 'app-rapport-consultations',
  templateUrl: './rapport-consultations.component.html',
  styleUrls: ['./rapport-consultations.component.scss']
})
export class RapportConsultationsComponent implements OnInit {
  allData: Consultations[] = [];
  filteredData: Consultations[] = [];
  loading = true;

  filtreDateDebut = '';
  filtreDateFin = '';
  filtreMotif = '';

  totalConsultations = 0;
  consultationsMois = 0;
  consultationsJour = 0;
  topMotifs: MotifStat[] = [];

  constructor(private realConsult: ConsultationService) {}

  ngOnInit(): void {
    this.realConsult.getAllConsultations().subscribe({
      next: data => {
        this.allData = [...data].sort((a, b) =>
          (b.dateConsultation || '').localeCompare(a.dateConsultation || '')
        );
        this.applyFilters();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    const today = new Date().toISOString().substring(0, 10);
    const month = today.substring(0, 7);

    this.filteredData = this.allData.filter(c => {
      const date = c.dateConsultation || '';
      if (this.filtreDateDebut && date < this.filtreDateDebut) return false;
      if (this.filtreDateFin && date > this.filtreDateFin) return false;
      if (this.filtreMotif && !(c.motif || '').toLowerCase().includes(this.filtreMotif.toLowerCase())) {
        return false;
      }
      return true;
    });

    this.totalConsultations = this.filteredData.length;
    this.consultationsMois = this.filteredData.filter(c => (c.dateConsultation || '').startsWith(month)).length;
    this.consultationsJour = this.filteredData.filter(c => (c.dateConsultation || '').startsWith(today)).length;
    this.topMotifs = this.buildTopMotifs(this.filteredData);
  }

  private buildTopMotifs(data: Consultations[]): MotifStat[] {
    const counts = new Map<string, number>();
    data.forEach(c => {
      const motif = (c.motif || 'Non renseigné').trim();
      counts.set(motif, (counts.get(motif) || 0) + 1);
    });
    const total = data.length || 1;
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, count]) => ({
        label,
        count,
        percent: Math.round((count / total) * 100)
      }));
  }

  exporter(): void {
    exportConsultationsExcel(this.filteredData, 'rapport-consultations-ukag');
  }

  reinitialiserFiltres(): void {
    this.filtreDateDebut = '';
    this.filtreDateFin = '';
    this.filtreMotif = '';
    this.applyFilters();
  }
}
