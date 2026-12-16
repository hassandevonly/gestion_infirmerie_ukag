import { Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { HistoApprovisionnement } from 'src/app/models/medicaments/histo-approvisionnement';
import { ApiService } from '../api/api.service';

@Injectable({ providedIn: 'root' })
export class HistoApprovisionnementsService {
  constructor(private api: ApiService) {}

  getHistoApprovisionnement(): Observable<HistoApprovisionnement[]> {
    return this.api.get<HistoApprovisionnement[]>('/historique');
  }

  addHistorique(histo: HistoApprovisionnement): Promise<void> {
    return firstValueFrom(this.api.post('/historique', histo)).then(() => undefined);
  }
}
