import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MedicamentsService } from '../medicaments/medicaments.service';

@Injectable({ providedIn: 'root' })
export class AppromedocsService {
  constructor(private medicamentsService: MedicamentsService) {}

  getAllMedicaments(): Observable<any[]> {
    return this.medicamentsService.getAllMedicaments();
  }

  deleteMedicament(id: string): Promise<void> {
    return this.medicamentsService.deleteMedicament(id);
  }
}
