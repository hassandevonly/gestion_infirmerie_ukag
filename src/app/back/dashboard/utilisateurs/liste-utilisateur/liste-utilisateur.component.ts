import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Utilisateurs } from 'src/app/models/utilisateurs/utilisateurs';
import { UtilisateursService } from 'src/app/services/utilisateurs/utilisateurs.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-liste-utilisateur',
  templateUrl: './liste-utilisateur.component.html',
  styleUrls: ['./liste-utilisateur.component.scss']
})
export class ListeUtilisateurComponent implements OnInit {
  utilisateurs: Utilisateurs[] = [];
  utilisateursFiltres: Utilisateurs[] = [];
  searchTerm = '';
  statutFiltre: 'actifs' | 'inactifs' | 'tous' = 'actifs';

  get countActifs(): number {
    return this.utilisateurs.filter(u => u.status === 'Actif').length;
  }

  get countInactifs(): number {
    return this.utilisateurs.filter(u => u.status !== 'Actif').length;
  }

  constructor(
    private utilisateurService: UtilisateursService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.chargerUtilisateurs();
  }

  chargerUtilisateurs(): void {
    this.utilisateurService.getUtilisateurs().subscribe((data: any[]) => {
      this.utilisateurs = data.map(item => ({
        ...item,
        status: this.normaliserStatut(item.status)
      }));
      this.filtrerUtilisateurs();
    });
  }

  normaliserStatut(status?: string): string {
    if (!status || status.toLowerCase() === 'actif') return 'Actif';
    if (status.toLowerCase() === 'inactif') return 'Inactif';
    return status;
  }

  getInitiales(user: Utilisateurs): string {
    const p = (user.prenom || '').charAt(0);
    const n = (user.nom || '').charAt(0);
    return `${p}${n}`.toUpperCase() || '?';
  }

  formatGenre(genre?: string): string {
    if (!genre) return 'Non renseigné';
    const g = genre.toLowerCase();
    if (g === 'homme' || g === 'masculin') return 'Masculin';
    if (g === 'femme' || g === 'féminin' || g === 'feminin') return 'Féminin';
    return genre;
  }

  formatRole(role?: string): string {
    if (!role) return '—';
    if (role === 'Medecin') return 'Médecin';
    return role;
  }

  getRoleBadgeClass(role?: string): string {
    const r = role || '';
    if (r === 'Admin') return 'badge-role-admin';
    if (r === 'Medecin' || r === 'Médecin') return 'badge-role-medecin';
    if (r === 'Logistique') return 'badge-role-logistique';
    if (r === 'Gestionnaire') return 'badge-role-gestionnaire';
    if (r === 'Infirmier') return 'badge-role-infirmier';
    return 'badge-role-default';
  }

  formatDateInscription(user: Utilisateurs & { date_inscription?: string }): string | null {
    return user.dateInscription || user.date_inscription || null;
  }

  filtrerUtilisateurs(): void {
    const term = this.searchTerm.toLowerCase().trim();
    this.utilisateursFiltres = this.utilisateurs.filter(user => {
      const matchSearch = !term ||
        user.nom?.toLowerCase().includes(term) ||
        user.prenom?.toLowerCase().includes(term) ||
        user.email?.toLowerCase().includes(term) ||
        user.contact?.toLowerCase().includes(term) ||
        user.typeCompte?.toLowerCase().includes(term) ||
        user.matricule?.toLowerCase().includes(term);
      const actif = user.status === 'Actif';
      const matchStatut =
        this.statutFiltre === 'tous' ||
        (this.statutFiltre === 'actifs' && actif) ||
        (this.statutFiltre === 'inactifs' && !actif);
      return matchSearch && matchStatut;
    });
  }

  modifierUtilisateur(user: Utilisateurs): void {
    const id = user.id || (user as Utilisateurs & { uid?: string }).uid;
    if (!id) {
      Swal.fire('Erreur', 'Identifiant utilisateur manquant.', 'error');
      return;
    }
    this.router.navigate(['/dashboard/utilisateurs/new-utilisateur'], {
      queryParams: { id },
      state: { utilisateur: { ...user, id } }
    });
  }

  async toggleStatut(user: Utilisateurs): Promise<void> {
    const actif = user.status === 'Actif';
    const action = actif ? 'désactiver' : 'activer';
    const isPraticien = user.typeCompte === 'Medecin' || user.typeCompte === 'Médecin';

    const result = await Swal.fire({
      title: `${actif ? 'Désactiver' : 'Activer'} l'utilisateur ?`,
      text: isPraticien && actif
        ? 'Le praticien sera désactivé (aucune suppression définitive).'
        : `Confirmer pour ${action} ${user.nom} ${user.prenom}.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: actif ? 'Désactiver' : 'Activer',
      cancelButtonText: 'Annuler'
    });

    if (result.isConfirmed && user.id) {
      const op = actif
        ? this.utilisateurService.desactiverUtilisateur(user.id)
        : this.utilisateurService.activerUtilisateur(user.id);
      await op;
      Swal.fire('Succès', `Utilisateur ${actif ? 'désactivé' : 'activé'}.`, 'success');
      this.chargerUtilisateurs();
    }
  }
}
