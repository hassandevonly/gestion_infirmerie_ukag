import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Consultations } from 'src/app/models/consultations/consultations';
import { formatPrescriptionDisplay } from 'src/app/models/consultations/prescription-line';
import { ConsultationPrintService } from 'src/app/services/consultation/consultation-print.service';
import { ConsultationService } from 'src/app/services/consultation/realtime/consultation.service';

@Component({
  selector: 'app-show-consultation',
  templateUrl: './show-consultation.component.html',
  styleUrls: ['./show-consultation.component.scss']
})
export class ShowConsultationComponent implements OnInit, OnDestroy {
  consultation: Consultations | null = null;
  loading = true;
  consultationId: string | null = null;
  private routeSub?: Subscription;

  constructor(
    private consultService: ConsultationService,
    private consultationPrintService: ConsultationPrintService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.routeSub = this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (!id) {
        this.router.navigate(['/dashboard/consultation/all-consultation']);
        return;
      }
      this.consultationId = id;
      this.chargerConsultation(id);
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
  }

  chargerConsultation(id: string): void {
    this.loading = true;
    this.consultService.getConsultationById(id).subscribe({
      next: data => {
        this.consultation = data ? { ...data, id } : null;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  getInitiales(): string {
    if (!this.consultation) return '?';
    const p = (this.consultation.prenom || '').charAt(0);
    const n = (this.consultation.nom || '').charAt(0);
    return `${p}${n}`.toUpperCase() || '?';
  }

  formatSexe(sexe?: string): string {
    if (!sexe) return 'Non renseigné';
    const s = sexe.toLowerCase();
    if (s === 'homme' || s === 'masculin' || s === 'm') return 'Homme';
    if (s === 'femme' || s === 'féminin' || s === 'feminin' || s === 'f') return 'Femme';
    return sexe;
  }

  formatTraitement(): string {
    if (!this.consultation) return '—';
    return formatPrescriptionDisplay(this.consultation.traitement, this.consultation.quantite);
  }

  formatDate(): string {
    if (!this.consultation?.dateConsultation) return '—';
    const d = new Date(this.consultation.dateConsultation);
    return isNaN(d.getTime())
      ? this.consultation.dateConsultation
      : d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  retourListe(): void {
    this.router.navigate(['/dashboard/consultation/all-consultation']);
  }

  modifier(): void {
    const id = this.consultationId || this.consultation?.id;
    if (!id) return;
    this.router.navigate(['/dashboard/consultations/edit-consultation', id]);
  }

  imprimer(): void {
    if (!this.consultation) return;
    this.consultationPrintService.imprimerOrdonnance(this.consultation);
  }
}
