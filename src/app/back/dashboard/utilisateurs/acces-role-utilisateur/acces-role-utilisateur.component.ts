import { Component, OnInit } from '@angular/core';
import { Utilisateurs } from 'src/app/models/utilisateurs/utilisateurs';
import { UtilisateursService } from 'src/app/services/utilisateurs/utilisateurs.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-acces-role-utilisateur',
  templateUrl: './acces-role-utilisateur.component.html',
  styleUrls: ['./acces-role-utilisateur.component.scss']
})
export class AccesRoleUtilisateurComponent implements OnInit {
  utilisateurs: Utilisateurs[] = [];
  utilisateursFiltres: Utilisateurs[] = [];
  searchTerm = '';

  constructor(private utilisateurService: UtilisateursService) {}

  ngOnInit(): void {
    this.chargerUtilisateurs();
  }

  chargerUtilisateurs(): void {
    this.utilisateurService.getUtilisateurs().subscribe((data: Utilisateurs[]) => {
      this.utilisateurs = data
        .filter(u => !!(u.nom?.trim() || u.email?.trim()))
        .map(u => ({
          ...u,
          status: this.normaliserStatut(u.status),
          typeCompte: this.normaliserRole(u.typeCompte)
        }));
      this.filtrer();
    });
  }

  filtrer(): void {
    const term = this.searchTerm.toLowerCase().trim();
    this.utilisateursFiltres = this.utilisateurs.filter(user =>
      !term ||
      user.nom?.toLowerCase().includes(term) ||
      user.prenom?.toLowerCase().includes(term) ||
      user.email?.toLowerCase().includes(term) ||
      user.typeCompte?.toLowerCase().includes(term)
    );
  }

  getInitiales(user: Utilisateurs): string {
    const p = (user.prenom || '').charAt(0);
    const n = (user.nom || '').charAt(0);
    return `${p}${n}`.toUpperCase() || '?';
  }

  normaliserStatut(status?: string): string {
    if (!status || status.toLowerCase() === 'actif') return 'Actif';
    if (status.toLowerCase() === 'inactif') return 'Inactif';
    return status;
  }

  normaliserRole(role?: string): string {
    if (!role) return '';
    if (role === 'Médecin') return 'Medecin';
    return role;
  }

  formatRoleLabel(role?: string): string {
    if (role === 'Medecin') return 'Médecin';
    return role || '';
  }

  changerRole(user: Utilisateurs): void {
    if (!user.id) return;

    this.utilisateurService.modifierUtilisateur(user.id, { typeCompte: user.typeCompte })
      .then(() => {
        Swal.fire(
          'Rôle mis à jour',
          `${user.prenom} ${user.nom} est maintenant ${this.formatRoleLabel(user.typeCompte)}.`,
          'success'
        );
      })
      .catch(() => {
        Swal.fire('Erreur', 'Impossible de mettre à jour le rôle.', 'error');
        this.chargerUtilisateurs();
      });
  }

  async basculerStatut(user: Utilisateurs): Promise<void> {
    if (!user.id) return;

    const actif = user.status === 'Actif';
    const nouveauStatut = actif ? 'Inactif' : 'Actif';

    const result = await Swal.fire({
      title: `${actif ? 'Désactiver' : 'Activer'} ce compte ?`,
      text: `${user.prenom} ${user.nom}`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: actif ? 'Désactiver' : 'Activer',
      cancelButtonText: 'Annuler'
    });

    if (!result.isConfirmed) return;

    try {
      await this.utilisateurService.modifierUtilisateur(user.id, { status: nouveauStatut });
      user.status = nouveauStatut;
      Swal.fire('Statut mis à jour', `Le compte est maintenant ${nouveauStatut}.`, 'success');
    } catch {
      Swal.fire('Erreur', 'Impossible de modifier le statut.', 'error');
    }
  }
}
