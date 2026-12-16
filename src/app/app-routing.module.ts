import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './back/auth/login/login.component';
import { InscriptionComponent } from './back/auth/inscription/inscription.component';
import { ForgotPasswordComponent } from './back/auth/forgot-password/forgot-password.component';
import { AllConsultationsComponent } from './back/dashboard/consultations/all-consultations/all-consultations.component';
import { NewConsultationComponent } from './back/dashboard/consultations/new-consultation/new-consultation.component';
import { ShowConsultationComponent } from './back/dashboard/consultations/show-consultation/show-consultation.component';
import { EditConsultationComponent } from './back/dashboard/consultations/edit-consultation/edit-consultation.component';
import { RapportConsultationsComponent } from './back/dashboard/consultations/rapport-consultations/rapport-consultations.component';
import { AccueilComponent } from './back/dashboard/accueil/accueil.component';
import { NewMedicamentComponent } from './back/dashboard/medicaments/new-medicament/new-medicament.component';
import { ListMedicamentComponent } from './back/dashboard/medicaments/list-medicament/list-medicament.component';
import { DetailMedicamentsComponent } from './back/dashboard/medicaments/detail-medicaments/detail-medicaments.component';
import { UpdateMedicamentComponent } from './back/dashboard/medicaments/update-medicament/update-medicament.component';
import { EditMedicamentComponent } from './back/dashboard/medicaments/edit-medicament/edit-medicament.component';
import { FirebaseUserResolverService } from './services/resolver/firebase-user-resolver.service';
import { HistoMedicamentComponent } from './back/dashboard/medicaments/histo-medicament/histo-medicament.component';
import { NewUtilisateurComponent } from './back/dashboard/utilisateurs/new-utilisateur/new-utilisateur.component';
import { ListeUtilisateurComponent } from './back/dashboard/utilisateurs/liste-utilisateur/liste-utilisateur.component';
import { AccesRoleUtilisateurComponent } from './back/dashboard/utilisateurs/acces-role-utilisateur/acces-role-utilisateur.component';
import { consultationAccessGuard } from './guards/consultation-access.guard';
import { roleAccessGuard } from './guards/role-access.guard';

const rapportsAccessGuard = roleAccessGuard(['Admin', 'Gestionnaire']);
const notificationsAccessGuard = roleAccessGuard(['Admin', 'Logistique', 'Gestionnaire']);
const medicamentsViewGuard = roleAccessGuard(['Admin', 'Gestionnaire', 'Logistique', 'Medecin']);
const medicamentsManageGuard = roleAccessGuard(['Admin', 'Gestionnaire', 'Logistique']);
const utilisateursAccessGuard = roleAccessGuard(['Admin', 'Gestionnaire']);
const parametresAccessGuard = roleAccessGuard(['Admin']);
import { AjustementStockComponent } from './back/dashboard/medicaments/ajustement-stock/ajustement-stock.component';
import { RapportMedicamentsComponent } from './back/dashboard/medicaments/rapport-medicaments/rapport-medicaments.component';
import { NotificationsPageComponent } from './back/dashboard/notifications/notifications-page.component';
import { ParametresComponent } from './back/dashboard/parametres/parametres.component';
import { RapportsAnalysesComponent } from './back/dashboard/rapports/rapports-analyses/rapports-analyses.component';
import { ProfilComponent } from './back/dashboard/profil/profil.component';

const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard/home', component: AccueilComponent,resolve: {user: FirebaseUserResolverService}},
  { path: 'dashboard/profil', component: ProfilComponent, resolve: {user: FirebaseUserResolverService} },
  { path: 'dashboard/rapports', component: RapportsAnalysesComponent, resolve: {user: FirebaseUserResolverService}, canActivate: [rapportsAccessGuard] },
  { path: 'inscription', component: InscriptionComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'dashboard/consultation/all-consultation', component: AllConsultationsComponent, canActivate: [consultationAccessGuard] },
  { path: 'dashboard/consultation/new-consultation', component: NewConsultationComponent, resolve: {user: FirebaseUserResolverService}, canActivate: [consultationAccessGuard] },
  { path: 'dashboard/consultation/rapport-consultations', component: RapportConsultationsComponent, canActivate: [consultationAccessGuard] },
  { path: 'dashboard/consultations/show-consultation/:id', component: ShowConsultationComponent, canActivate: [consultationAccessGuard] },
  { path: 'dashboard/consultations/edit-consultation/:id', component: EditConsultationComponent, resolve: {user: FirebaseUserResolverService}, canActivate: [consultationAccessGuard] },
  { path: 'dashboard/medicaments/new-medicament', component: NewMedicamentComponent, resolve: {user: FirebaseUserResolverService}, canActivate: [medicamentsManageGuard] },
  { path: 'dashboard/medicaments/list-medicament', component: ListMedicamentComponent, canActivate: [medicamentsViewGuard] },
  { path: 'dashboard/medicaments/detail-medicament/:id', component: DetailMedicamentsComponent, resolve: {user: FirebaseUserResolverService}, canActivate: [medicamentsViewGuard] },
  { path: 'dashboard/medicaments/edit-medicament/:id', component: EditMedicamentComponent, resolve: {user: FirebaseUserResolverService}, canActivate: [medicamentsManageGuard] },
  { path: 'dashboard/medicaments/ajustement-stock', component: AjustementStockComponent, resolve: {user: FirebaseUserResolverService}, canActivate: [medicamentsManageGuard] },
  { path: 'dashboard/medicaments/update-medicament', redirectTo: 'dashboard/medicaments/ajustement-stock', pathMatch: 'full' },
  { path: 'dashboard/medicaments/histo-approvisionnement', component: HistoMedicamentComponent, resolve: {user: FirebaseUserResolverService}, canActivate: [medicamentsViewGuard] },
  { path: 'dashboard/medicaments/rapport-medicaments', component: RapportMedicamentsComponent, resolve: {user: FirebaseUserResolverService}, canActivate: [medicamentsViewGuard] },
  { path: 'dashboard/notifications', component: NotificationsPageComponent, resolve: {user: FirebaseUserResolverService}, canActivate: [notificationsAccessGuard] },
  { path: 'dashboard/parametres', component: ParametresComponent, resolve: {user: FirebaseUserResolverService}, canActivate: [parametresAccessGuard] },
  { path: 'dashboard/utilisateurs/new-utilisateur', component: NewUtilisateurComponent, resolve: {user: FirebaseUserResolverService}, canActivate: [utilisateursAccessGuard] },
  { path: 'dashboard/utilisateurs/list-utilisateur', component: ListeUtilisateurComponent, canActivate: [utilisateursAccessGuard] },
  { path: 'dashboard/utilisateurs/acces-role-utilisateur', component: AccesRoleUtilisateurComponent, canActivate: [utilisateursAccessGuard] },



];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
