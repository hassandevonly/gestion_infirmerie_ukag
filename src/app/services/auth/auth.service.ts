import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, firstValueFrom, map, Observable } from 'rxjs';
import { Utilisateurs } from 'src/app/models/utilisateurs/utilisateurs';
import { ApiService } from 'src/app/services/api/api.service';
import Swal from 'sweetalert2';

export interface CurrentUserProfile {
  dbKey: string;
  user: Utilisateurs;
  emailVerified: boolean;
}

const TOKEN_KEY = 'ukag_infirmerie_token';
const USER_KEY = 'ukag_infirmerie_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private userSubject = new BehaviorSubject<Utilisateurs | null>(this.readStoredUser());
  private localProfilePatch$ = new BehaviorSubject<Partial<Utilisateurs> | null>(null);

  constructor(private api: ApiService, private route: Router) {}

  async login(email: string, password: string): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.api.post<{ token: string; user: Utilisateurs }>('/auth/login', { email, password })
      );
      localStorage.setItem(TOKEN_KEY, result.token);
      this.storeUser(result.user);
      await Swal.fire({
        icon: 'success',
        title: 'Connexion réussie!',
        text: 'Bienvenue sur votre tableau de bord',
        timer: 1500,
        showConfirmButton: false
      });
      this.route.navigate(['/dashboard/home']);
    } catch (error: any) {
      const message = error?.error?.message || 'Identifiants incorrects';
      await Swal.fire({
        icon: 'error',
        title: 'Erreur de connexion',
        text: message,
        confirmButtonText: 'OK'
      });
      throw error;
    }
  }

  async saveUser(user: Utilisateurs, password: string): Promise<void> {
    try {
      await firstValueFrom(this.api.post('/auth/register', { ...user, password }));
      await Swal.fire({
        icon: 'success',
        title: 'Compte créé',
        text: 'Vous pouvez maintenant vous connecter.',
        timer: 1800,
        showConfirmButton: false
      });
      this.route.navigate(['/login']);
    } catch (error: any) {
      await Swal.fire({
        icon: 'error',
        title: 'Inscription impossible',
        text: error?.error?.message || 'Vérifiez les informations saisies.'
      });
      throw error;
    }
  }

  async deconnexion(): Promise<void> {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.userSubject.next(null);
    await Swal.fire({
      icon: 'success',
      title: 'Déconnexion réussie',
      timer: 1200,
      showConfirmButton: false
    });
    this.route.navigate(['/login']);
  }

  getUserRole(): Observable<string | null> {
    return this.userSubject.pipe(map(user => user?.typeCompte || null));
  }

  getFilteredUserById(id: string): Observable<Utilisateurs | null> {
    const current = this.userSubject.value;
    if (current && current.id === id) {
      return this.userSubject.asObservable();
    }
    return this.api.get<Utilisateurs | null>(`/utilisateurs/${id}`);
  }

  getCurrentUserProfile(): Observable<CurrentUserProfile | null> {
    return this.userSubject.pipe(map(user => this.toProfile(user)));
  }

  watchCurrentUserDisplayName(): Observable<string> {
    return this.userSubject.pipe(
      map(user => `${user?.prenom || ''} ${user?.nom || ''}`.trim() || user?.email || '')
    );
  }

  updateLocalProfile(user: Partial<Utilisateurs>): void {
    const current = this.userSubject.value;
    if (!current) {
      return;
    }
    this.storeUser({ ...current, ...user });
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    try {
      await firstValueFrom(this.api.put('/auth/password', { currentPassword, newPassword }));
    } catch (error: any) {
      throw new Error(error?.error?.message || 'Mot de passe actuel incorrect.');
    }
  }

  async sendVerificationMail(): Promise<void> {
    await Swal.fire({
      icon: 'info',
      title: 'Vérification email',
      text: 'Les comptes sont validés directement par l\'administrateur.'
    });
  }

  async resetPassword(email: string): Promise<void> {
    await Swal.fire({
      icon: 'info',
      title: 'Réinitialisation',
      text: `Demandez à un administrateur de réinitialiser le mot de passe de ${email}.`
    });
  }

  currentUid(): string | null {
    return this.userSubject.value?.id || null;
  }

  private toProfile(user: Utilisateurs | null): CurrentUserProfile | null {
    if (!user?.id) {
      return null;
    }
    return {
      dbKey: user.id,
      user: { ...user, ...(this.localProfilePatch$.value || {}) },
      emailVerified: true
    };
  }

  private storeUser(user: Utilisateurs): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.userSubject.next(user);
  }

  private readStoredUser(): Utilisateurs | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as Utilisateurs;
    } catch {
      return null;
    }
  }
}
