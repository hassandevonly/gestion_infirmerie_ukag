import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { LoginComponent } from './back/auth/login/login.component';
import { LandingPageComponent } from './back/auth/landing-page/landing-page.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { InscriptionComponent } from './back/auth/inscription/inscription.component';
import { RegisterComponent } from './back/auth/register/register.component';
import { ForgotPasswordComponent } from './back/auth/forgot-password/forgot-password.component';
import { AccueilComponent } from './back/dashboard/accueil/accueil.component';
import { AllConsultationsComponent } from './back/dashboard/consultations/all-consultations/all-consultations.component';
import { EditConsultationComponent } from './back/dashboard/consultations/edit-consultation/edit-consultation.component';
import { RapportConsultationsComponent } from './back/dashboard/consultations/rapport-consultations/rapport-consultations.component';
import { NewConsultationComponent } from './back/dashboard/consultations/new-consultation/new-consultation.component';
import { ShowConsultationComponent } from './back/dashboard/consultations/show-consultation/show-consultation.component';
import { SidebarComponent } from './back/dashboard/includes/sidebar/sidebar.component';
import { DetailMedicamentsComponent } from './back/dashboard/medicaments/detail-medicaments/detail-medicaments.component';
import { ListMedicamentComponent } from './back/dashboard/medicaments/list-medicament/list-medicament.component';
import { EditMedicamentComponent } from './back/dashboard/medicaments/edit-medicament/edit-medicament.component';
import { NewMedicamentComponent } from './back/dashboard/medicaments/new-medicament/new-medicament.component';
import { UpdateMedicamentComponent } from './back/dashboard/medicaments/update-medicament/update-medicament.component';
import { FooterComponent } from './back/dashboard/includes/footer/footer.component';
import { HistoMedicamentComponent } from './back/dashboard/medicaments/histo-medicament/histo-medicament.component';
import { NewUtilisateurComponent } from './back/dashboard/utilisateurs/new-utilisateur/new-utilisateur.component';
import { ListeUtilisateurComponent } from './back/dashboard/utilisateurs/liste-utilisateur/liste-utilisateur.component';
import { AccesRoleUtilisateurComponent } from './back/dashboard/utilisateurs/acces-role-utilisateur/acces-role-utilisateur.component';
import { AjustementStockComponent } from './back/dashboard/medicaments/ajustement-stock/ajustement-stock.component';
import { RapportMedicamentsComponent } from './back/dashboard/medicaments/rapport-medicaments/rapport-medicaments.component';
import { NotificationsPageComponent } from './back/dashboard/notifications/notifications-page.component';
import { ParametresComponent } from './back/dashboard/parametres/parametres.component';
import { RapportsAnalysesComponent } from './back/dashboard/rapports/rapports-analyses/rapports-analyses.component';
import { ProfilComponent } from './back/dashboard/profil/profil.component';
import { ConsultationPrintOverlayComponent } from './shared/consultation-print-overlay/consultation-print-overlay.component';
import { PrescriptionLinesComponent } from './shared/prescription-lines/prescription-lines.component';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    LandingPageComponent,
    InscriptionComponent,
    RegisterComponent,
    ForgotPasswordComponent,
    AccueilComponent,
    AllConsultationsComponent,
    EditConsultationComponent,
    RapportConsultationsComponent,
    NewConsultationComponent,
    ShowConsultationComponent,
    SidebarComponent,
    DetailMedicamentsComponent,
    ListMedicamentComponent,
    EditMedicamentComponent,
    NewMedicamentComponent,
    UpdateMedicamentComponent,
    FooterComponent,
    HistoMedicamentComponent,
    NewUtilisateurComponent,
    ListeUtilisateurComponent,
    AccesRoleUtilisateurComponent,
    AjustementStockComponent,
    RapportMedicamentsComponent,
    NotificationsPageComponent,
    ParametresComponent,
    RapportsAnalysesComponent,
    ProfilComponent,
    ConsultationPrintOverlayComponent,
    PrescriptionLinesComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    AppRoutingModule,
    ReactiveFormsModule,
    FormsModule,
    SweetAlert2Module.forRoot()
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
