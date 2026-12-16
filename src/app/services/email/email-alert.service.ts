import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';

export interface EmailAlertPayload {
  to: string[];
  subject: string;
  body: string;
}

/**
 * Service prêt à configurer pour l'envoi d'alertes email.
 *
 * Variables d'environnement à renseigner dans environment.ts :
 * - smtpHost, smtpPort, smtpUser, smtpPassword, emailFrom
 * - emailAlertsEnabled (boolean)
 * - emailAlertRecipients: { admin, logistique, medecin }
 *
 * Brancher un backend (Cloud Function, API Node, etc.) sur emailApiUrl
 * pour l'envoi SMTP réel.
 */
@Injectable({ providedIn: 'root' })
export class EmailAlertService {

  constructor(private http: HttpClient) {}

  sendAlert(payload: EmailAlertPayload): void {
    const cfg = environment as typeof environment & {
      emailAlertsEnabled?: boolean;
      emailApiUrl?: string;
    };

    if (!cfg.emailAlertsEnabled) {
      console.info('[EmailAlert] Envoi désactivé. Payload :', payload);
      return;
    }

    if (cfg.emailApiUrl) {
      this.http.post(cfg.emailApiUrl, payload).subscribe({
        error: err => console.error('[EmailAlert] Erreur envoi :', err)
      });
    } else {
      console.warn('[EmailAlert] emailApiUrl non configuré. Configurez SMTP via backend.');
    }
  }

  alertStockCritique(medicament: string, quantite: number, seuil: number): void {
    this.sendAlert({
      to: this.getRecipients(),
      subject: `[UKAG Infirmerie] Stock critique – ${medicament}`,
      body: `Le médicament ${medicament} est en stock critique : ${quantite} unité(s) (seuil : ${seuil}).`
    });
  }

  alertRupture(medicament: string): void {
    this.sendAlert({
      to: this.getRecipients(),
      subject: `[UKAG Infirmerie] Rupture – ${medicament}`,
      body: `Le médicament ${medicament} est en rupture de stock.`
    });
  }

  alertExpiration(medicament: string, date: string): void {
    this.sendAlert({
      to: this.getRecipients(),
      subject: `[UKAG Infirmerie] Expiration proche – ${medicament}`,
      body: `Le médicament ${medicament} expire le ${date}.`
    });
  }

  private getRecipients(): string[] {
    const cfg = environment as typeof environment & {
      emailAlertRecipients?: { admin?: string; logistique?: string; medecin?: string };
    };
    const r = cfg.emailAlertRecipients;
    return [r?.admin, r?.logistique, r?.medecin].filter(Boolean) as string[];
  }
}
