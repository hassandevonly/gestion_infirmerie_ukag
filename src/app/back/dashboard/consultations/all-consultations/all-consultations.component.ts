import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Consultations } from 'src/app/models/consultations/consultations';
import { AuthService } from 'src/app/services/auth/auth.service';
import { formatPrescriptionDisplay } from 'src/app/models/consultations/prescription-line';
import { ConsultationPrintService } from 'src/app/services/consultation/consultation-print.service';
import { ConsultationService } from 'src/app/services/consultation/realtime/consultation.service';
import { exportConsultationsExcel } from 'src/app/utils/consultation-export.util';

@Component({
  selector: 'app-all-consultations',
  templateUrl: './all-consultations.component.html',
  styleUrls: ['./all-consultations.component.scss']
})
export class AllConsultationsComponent implements OnInit, OnDestroy {
  consultations: Consultations[] = [];
  consultationsBrutes: Consultations[] = [];
  filteredData: Consultations[] = [];
  searchTerm = '';
  loading = true;
  role: string | null = null;
  private subs = new Subscription();

  /** Consultations avec au minimum un patient et un motif */
  get consultationsValides(): Consultations[] {
    return this.consultations;
  }

  get consultationsMasquees(): number {
    return this.consultationsBrutes.length - this.consultations.length;
  }

  get totalConsultations(): number {
    return this.consultationsValides.length;
  }

  get consultationsMois(): number {
    const now = new Date();
    return this.consultationsValides.filter(c => this.parseDate(c)?.getMonth() === now.getMonth()
      && this.parseDate(c)?.getFullYear() === now.getFullYear()).length;
  }

  get consultationsJour(): number {
    const today = new Date().toDateString();
    return this.consultationsValides.filter(c => this.parseDate(c)?.toDateString() === today).length;
  }

  constructor(
    private consultationService: ConsultationService,
    private consultationPrintService: ConsultationPrintService,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.subs.add(
      this.authService.getUserRole().subscribe(userRole => {
        this.role = userRole;
      })
    );

    this.subs.add(
      this.consultationService.getAllConsultations().subscribe({
        next: data => {
          this.consultationsBrutes = data;
          this.consultations = data
            .filter(c => this.estConsultationAffichable(c))
            .sort((a, b) =>
              (this.parseDate(b)?.getTime() || 0) - (this.parseDate(a)?.getTime() || 0)
            );
          this.filterConsultations();
          this.loading = false;
        },
        error: () => {
          this.loading = false;
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  getInitiales(consult: Consultations): string {
    const p = (consult.prenom || '').charAt(0);
    const n = (consult.nom || '').charAt(0);
    return `${p}${n}`.toUpperCase() || '?';
  }

  formatSexe(sexe?: string): string {
    if (!sexe) return '—';
    const s = sexe.toLowerCase();
    if (s === 'homme' || s === 'masculin' || s === 'm') return 'Homme';
    if (s === 'femme' || s === 'féminin' || s === 'feminin' || s === 'f') return 'Femme';
    return sexe;
  }

  formatDate(consult: Consultations): string {
    const d = this.parseDate(consult);
    if (!d) return consult.dateConsultation || '—';
    return d.toLocaleDateString('fr-FR');
  }

  formatTraitement(consult: Consultations): string {
    return formatPrescriptionDisplay(consult.traitement, consult.quantite);
  }

  formatDiagnostic(diagnostic?: string): string {
    const v = (diagnostic || '').trim();
    if (!v || v === '????') return 'Non renseigné';
    return v;
  }

  formatMedecin(consult: Consultations): string {
    return consult.nom_medecin || consult.praticien || '—';
  }

  /** Exclut les fiches vides laissées en base (sans patient ni motif) */
  private estConsultationAffichable(c: Consultations): boolean {
    const nom = (c.nom || '').trim();
    const prenom = (c.prenom || '').trim();
    const motif = (c.motif || '').trim();
    return !!(nom || prenom) && !!motif;
  }

  private parseDate(consult: Consultations): Date | null {
    if (!consult.dateConsultation) return null;
    const d = new Date(consult.dateConsultation);
    return isNaN(d.getTime()) ? null : d;
  }

  filterConsultations(): void {
    const term = this.searchTerm.toLowerCase().trim();
    this.filteredData = this.consultations.filter(consult => {
      if (!term) return true;
      return [
        consult.nom,
        consult.prenom,
        consult.matricule,
        consult.motif,
        consult.diagnostic,
        consult.traitement,
        consult.telephone,
        consult.nom_medecin
      ].some(v => (v || '').toString().toLowerCase().includes(term));
    });
  }

  viewConsultation(consult: Consultations): void {
    if (!consult.id) return;
    this.router.navigate(['/dashboard/consultations/show-consultation', consult.id]);
  }

  editConsultation(consult: Consultations): void {
    if (!consult.id) return;
    this.router.navigate(['/dashboard/consultations/edit-consultation', consult.id]);
  }

  deleteConsultation(consult: Consultations): void {
    if (!consult.id) return;
    this.consultationService.deleteConsultation(consult.id);
  }

  imprimerConsultation(consultation: Consultations): void {
    this.consultationPrintService.imprimerOrdonnance(consultation);
  }

  exporter(): void {
    exportConsultationsExcel(this.consultationsBrutes, 'consultations-ukag');
  }
}
