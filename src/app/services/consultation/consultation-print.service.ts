import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Consultations } from 'src/app/models/consultations/consultations';

export interface ConsultationPrintState {
  visible: boolean;
  consultation: Consultations | null;
}

@Injectable({ providedIn: 'root' })
export class ConsultationPrintService {
  private readonly state$ = new BehaviorSubject<ConsultationPrintState>({
    visible: false,
    consultation: null
  });

  readonly printState$ = this.state$.asObservable();

  imprimerOrdonnance(consultation: Consultations): void {
    this.state$.next({ visible: true, consultation });
  }

  fermer(): void {
    this.state$.next({ visible: false, consultation: null });
  }
}
