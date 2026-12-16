import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Utilisateurs } from 'src/app/models/utilisateurs/utilisateurs';
import { UtilisateursService } from 'src/app/services/utilisateurs/utilisateurs.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-new-utilisateur',
  templateUrl: './new-utilisateur.component.html',
  styleUrls: ['./new-utilisateur.component.scss']
})
export class NewUtilisateurComponent implements OnInit, OnDestroy {
  utilisateurForm!: FormGroup;
  loading = false;
  loadingUser = false;
  editMode = false;
  utilisateurId: string | null = null;
  private routeSub?: Subscription;

  constructor(
    private fb: FormBuilder,
    private utilisateurService: UtilisateursService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.utilisateurForm = this.buildForm(false);

    this.routeSub = this.route.queryParamMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.activerModeEdition(id);
      } else {
        this.activerModeCreation();
      }
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
  }

  private buildForm(editMode: boolean): FormGroup {
    return this.fb.group({
      nom: ['', Validators.required],
      prenom: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      contact: ['', Validators.required],
      genre: ['', Validators.required],
      typeCompte: ['', Validators.required],
      matricule: [''],
      password: ['', editMode ? [] : [Validators.required, Validators.minLength(6)]],
      status: ['Actif']
    });
  }

  private activerModeCreation(): void {
    this.editMode = false;
    this.utilisateurId = null;
    this.loadingUser = false;
    this.utilisateurForm = this.buildForm(false);
  }

  private activerModeEdition(id: string): void {
    this.editMode = true;
    this.utilisateurId = id;
    this.utilisateurForm = this.buildForm(true);
    this.utilisateurForm.get('email')?.disable();

    const stateUser = history.state?.utilisateur as Utilisateurs | undefined;
    if (stateUser?.id === id) {
      this.remplirFormulaire(stateUser);
    }

    this.chargerUtilisateur(id);
  }

  chargerUtilisateur(id: string): void {
    this.loadingUser = true;
    this.utilisateurService.getUtilisateurOnce(id)
      .then(user => {
        if (!user) {
          Swal.fire('Erreur', 'Utilisateur introuvable.', 'error');
          this.router.navigate(['/dashboard/utilisateurs/list-utilisateur']);
          return;
        }
        this.remplirFormulaire(user);
      })
      .catch(() => {
        Swal.fire('Erreur', 'Impossible de charger l\'utilisateur.', 'error');
        this.router.navigate(['/dashboard/utilisateurs/list-utilisateur']);
      })
      .finally(() => {
        this.loadingUser = false;
      });
  }

  private remplirFormulaire(user: Utilisateurs): void {
    this.utilisateurForm.patchValue({
      nom: user.nom || '',
      prenom: user.prenom || '',
      email: user.email || '',
      contact: user.contact || '',
      genre: this.normaliserGenre(user.genre),
      typeCompte: this.normaliserRole(user.typeCompte),
      matricule: user.matricule || '',
      password: '',
      status: this.normaliserStatut(user.status)
    });
  }

  normaliserGenre(genre?: string): string {
    if (!genre) return '';
    const g = genre.toLowerCase();
    if (g === 'homme' || g === 'masculin') return 'Masculin';
    if (g === 'femme' || g === 'féminin' || g === 'feminin') return 'Féminin';
    return genre;
  }

  normaliserRole(role?: string): string {
    if (!role) return '';
    if (role === 'Médecin') return 'Medecin';
    return role;
  }

  normaliserStatut(status?: string): string {
    if (!status || status.toLowerCase() === 'actif') return 'Actif';
    if (status.toLowerCase() === 'inactif') return 'Inactif';
    return status;
  }

  onSubmitUtilisateur(): void {
    if (this.utilisateurForm.invalid) {
      this.utilisateurForm.markAllAsTouched();
      Swal.fire({
        icon: 'warning',
        title: 'Formulaire incomplet',
        text: 'Veuillez remplir tous les champs requis.'
      });
      return;
    }

    this.loading = true;

    if (this.editMode && this.utilisateurId) {
      this.mettreAJourUtilisateur();
      return;
    }

    const data = this.utilisateurForm.value;
    this.utilisateurService.ajouterUtilisateurComplet(data)
      .then(() => {
        Swal.fire({
          icon: 'success',
          title: 'Succès',
          text: 'Utilisateur ajouté et email de vérification envoyé !',
          timer: 2500,
          showConfirmButton: false
        });
        this.router.navigate(['/dashboard/utilisateurs/list-utilisateur']);
      })
      .catch((error) => {
        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: error.message || 'Erreur lors de la création de l\'utilisateur.'
        });
      })
      .finally(() => {
        this.loading = false;
      });
  }

  private mettreAJourUtilisateur(): void {
    const raw = this.utilisateurForm.getRawValue();

    this.utilisateurService.modifierUtilisateur(this.utilisateurId!, {
      nom: raw.nom,
      prenom: raw.prenom,
      email: raw.email,
      contact: raw.contact,
      genre: raw.genre,
      typeCompte: raw.typeCompte,
      matricule: raw.matricule || '',
      status: raw.status
    })
      .then(() => {
        Swal.fire({
          icon: 'success',
          title: 'Succès',
          text: 'Utilisateur mis à jour.',
          timer: 2000,
          showConfirmButton: false
        });
        this.router.navigate(['/dashboard/utilisateurs/list-utilisateur']);
      })
      .catch(() => {
        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: 'Impossible de mettre à jour l\'utilisateur.'
        });
      })
      .finally(() => {
        this.loading = false;
      });
  }

  annuler(): void {
    this.router.navigate(['/dashboard/utilisateurs/list-utilisateur']);
  }
}
