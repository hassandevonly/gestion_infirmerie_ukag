import { Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { Utilisateurs } from 'src/app/models/utilisateurs/utilisateurs';
import { ApiService } from '../api/api.service';

@Injectable({ providedIn: 'root' })
export class UtilisateursService {
  constructor(private api: ApiService) {}

  getUtilisateurs(): Observable<Utilisateurs[]> {
    return this.api.get<Utilisateurs[]>('/utilisateurs');
  }

  getUtilisateurOnce(id: string): Promise<Utilisateurs | null> {
    return firstValueFrom(this.api.get<Utilisateurs | null>(`/utilisateurs/${id}`));
  }

  getUtilisateursMedecins(): Observable<Utilisateurs[]> {
    return new Observable(observer => {
      this.getUtilisateurs().subscribe({
        next: list => observer.next(list.filter(user => user.typeCompte === 'Medecin' || user.typeCompte === 'Médecin')),
        error: err => observer.error(err)
      });
    });
  }

  ajouterUtilisateurComplet(utilisateur: Utilisateurs): Promise<void> {
    return firstValueFrom(this.api.post('/auth/register', utilisateur)).then(() => undefined);
  }

  desactiverUtilisateur(id: string): Promise<void> {
    return this.modifierUtilisateur(id, { status: 'Inactif' });
  }

  activerUtilisateur(id: string): Promise<void> {
    return this.modifierUtilisateur(id, { status: 'Actif' });
  }

  supprimerUtilisateur(id: string): Promise<void> {
    return this.desactiverUtilisateur(id);
  }

  modifierUtilisateur(id: string, data: Partial<Utilisateurs>): Promise<void> {
    const { password, id: _id, dateInscription, ...safeData } = data as Utilisateurs;
    const payload = password ? { ...safeData, password } : safeData;
    return firstValueFrom(this.api.put(`/utilisateurs/${id}`, payload)).then(() => undefined);
  }
}
