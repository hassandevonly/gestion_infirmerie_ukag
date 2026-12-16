import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { ConsultationPrintService } from 'src/app/services/consultation/consultation-print.service';
import { buildOrdonnanceViewModel, OrdonnanceViewModel } from 'src/app/services/consultation/consultation-print.utils';

@Component({
  selector: 'app-consultation-print-overlay',
  templateUrl: './consultation-print-overlay.component.html',
  styleUrls: ['./consultation-print-overlay.component.scss']
})
export class ConsultationPrintOverlayComponent implements OnInit, OnDestroy {
  visible = false;
  vm: OrdonnanceViewModel | null = null;
  logoError = false;
  private sub?: Subscription;

  constructor(private printService: ConsultationPrintService) {}

  ngOnInit(): void {
    this.sub = this.printService.printState$.subscribe(state => {
      this.visible = state.visible;
      this.logoError = false;
      this.vm = state.consultation ? buildOrdonnanceViewModel(state.consultation) : null;
      if (this.visible) {
        document.body.classList.add('ukag-print-open');
      } else {
        document.body.classList.remove('ukag-print-open');
      }
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    document.body.classList.remove('ukag-print-open');
  }

  fermer(): void {
    this.printService.fermer();
  }

  imprimer(): void {
    if (!this.vm) return;

    const terminer = () => {
      document.body.classList.remove('ukag-printing');
      window.removeEventListener('afterprint', terminer);
    };

    document.body.classList.add('ukag-printing');
    window.addEventListener('afterprint', terminer);
    window.print();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('ukag-print-overlay')) {
      this.fermer();
    }
  }
}
