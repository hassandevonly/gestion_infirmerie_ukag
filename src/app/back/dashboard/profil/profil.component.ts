import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Utilisateurs } from 'src/app/models/utilisateurs/utilisateurs';
import { AuthService, CurrentUserProfile } from 'src/app/services/auth/auth.service';
import { UtilisateursService } from 'src/app/services/utilisateurs/utilisateurs.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-profil',
  templateUrl: './profil.component.html',
  styleUrls: ['./profil.component.scss']
})
export class ProfilComponent implements OnInit {
  profile: CurrentUserProfile | null = null;
  profilForm!: FormGroup;
  passwordForm!: FormGroup;
  loadingProfile = true;
  savingProfile = false;
  savingPassword = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private utilisateursService: UtilisateursService
  ) {}

  ngOnInit(): void {
    this.profilForm = this.fb.group({
      nom: ['', Validators.required],
      prenom: ['', Validators.required],
      contact: ['', Validators.required],
      genre: ['', Validators.required],
      matricule: ['']
    });

    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required, Validators.minLength(6)]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    });

    this.chargerProfil();
  }

  chargerProfil(): void {
    this.loadingProfile = true;
    this.authService.getCurrentUserProfile().subscribe({
      next: profile => {
        this.profile = profile;
        if (profile) {
          this.profilForm.patchValue({
            nom: profile.user.nom || '',
            prenom: profile.user.prenom || '',
            contact: profile.user.contact || '',
            genre: profile.user.genre || '',
            matricule: profile.user.matricule || ''
          });
        }
        this.loadingProfile = false;
      },
      error: () => {
        this.loadingProfile = false;
        Swal.fire('Erreur', 'Impossible de charger votre profil.', 'error');
      }
    });
  }

  get nomComplet(): string {
    if (!this.profile?.user) {
      return '';
    }
    return `${this.profile.user.prenom || ''} ${this.profile.user.nom || ''}`.trim();
  }

  get dateInscription(): string | null {
    const user = this.profile?.user as Utilisateurs & { date_inscription?: string } | undefined;
    return user?.dateInscription || user?.date_inscription || null;
  }

  get statutLabel(): string {
    const status = this.profile?.user.status;
    if (!status || status.toLowerCase() === 'actif') {
      return 'Actif';
    }
    return 'Inactif';
  }

  async enregistrerProfil(): Promise<void> {
    if (!this.profile || this.profilForm.invalid) {
      this.profilForm.markAllAsTouched();
      return;
    }

    this.savingProfile = true;
    const { nom, prenom, contact, genre, matricule } = this.profilForm.value;

    try {
      await this.utilisateursService.modifierUtilisateur(this.profile.dbKey, {
        nom,
        prenom,
        contact,
        genre,
        matricule: matricule || ''
      });

      this.profile = {
        ...this.profile,
        user: { ...this.profile.user, nom, prenom, contact, genre, matricule }
      };

      this.authService.updateLocalProfile({ nom, prenom, contact, genre, matricule });

      await Swal.fire('Profil mis à jour', 'Vos informations ont été enregistrées.', 'success');
    } catch {
      await Swal.fire('Erreur', 'La mise à jour du profil a échoué.', 'error');
    } finally {
      this.savingProfile = false;
    }
  }

  async changerMotDePasse(): Promise<void> {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const { currentPassword, newPassword, confirmPassword } = this.passwordForm.value;
    if (newPassword !== confirmPassword) {
      await Swal.fire('Erreur', 'Les mots de passe ne correspondent pas.', 'warning');
      return;
    }

    this.savingPassword = true;
    try {
      await this.authService.changePassword(currentPassword, newPassword);
      this.passwordForm.reset();
      await Swal.fire('Succès', 'Votre mot de passe a été modifié.', 'success');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Mot de passe actuel incorrect.';
      await Swal.fire('Erreur', message, 'error');
    } finally {
      this.savingPassword = false;
    }
  }

  async renvoyerVerification(): Promise<void> {
    try {
      await this.authService.sendVerificationMail();
    } catch {
      // SweetAlert géré dans le service
    }
  }

  async demanderReinitialisation(): Promise<void> {
    const email = this.profile?.user.email;
    if (!email) {
      return;
    }
    try {
      await this.authService.resetPassword(email);
    } catch {
      // SweetAlert géré dans le service
    }
  }
}
