import { Consultations } from 'src/app/models/consultations/consultations';
import { parsePrescription } from 'src/app/models/consultations/prescription-line';

export interface OrdonnanceViewModel {
  patient: string;
  date: string;
  medecin: string;
  motif: string;
  diagnostic: string;
  matricule: string;
  telephone: string;
  sexe: string;
  age: string;
  quantite: string;
  traitements: string[];
  logoUrl: string;
}

export function buildOrdonnanceViewModel(consultation: Consultations): OrdonnanceViewModel {
  const base = getAppBaseUrl();
  return {
    patient: `${consultation.prenom || ''} ${consultation.nom || ''}`.trim() || 'Inconnu',
    date: formatDate(consultation),
    medecin: consultation.nom_medecin || '—',
    motif: consultation.motif || '—',
    diagnostic: consultation.diagnostic || '—',
    matricule: consultation.matricule || '—',
    telephone: consultation.telephone || '—',
    sexe: formatSexe(consultation.sexe),
    age: consultation.age ? `${consultation.age} ans` : '—',
    quantite: consultation.quantite || '—',
    traitements: formatTraitementsAvecQuantite(consultation),
    logoUrl: `${base}assets/img/logo-infirmerie.png`
  };
}

export function buildPrintDocumentHtml(vm: OrdonnanceViewModel): string {
  const listeTraitements = vm.traitements.length
    ? vm.traitements.map(t => `<li>${escapeHtml(t)}</li>`).join('')
    : '<li>Aucune prescription</li>';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Ordonnance — ${escapeHtml(vm.patient)}</title>
  <style>
    @page { margin: 15mm; }
    body { font-family: Arial, sans-serif; color: #252525; line-height: 1.5; margin: 0; padding: 24px; }
    .header { display: flex; align-items: center; gap: 16px; border-bottom: 3px solid #5BAA59; padding-bottom: 12px; margin-bottom: 20px; }
    .logo { width: 80px; height: auto; }
    .logo-fallback { width: 80px; height: 80px; background: #13274F; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: bold; border-radius: 8px; }
    h1 { margin: 0 0 4px; font-size: 1.1rem; color: #13274F; }
    .clinic-info p { margin: 2px 0; font-size: 0.85rem; color: #555; }
    .doc-title { text-align: center; font-size: 1.2rem; font-weight: bold; color: #13274F; margin: 0 0 16px; text-transform: uppercase; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 20px; margin-bottom: 20px; font-size: 0.9rem; }
    .label { display: block; font-size: 0.7rem; text-transform: uppercase; color: #888; }
    .section { margin-bottom: 16px; padding: 12px; border: 1px solid #e8e4df; border-radius: 8px; background: #fafaf7; }
    .section h2 { margin: 0 0 8px; font-size: 0.75rem; text-transform: uppercase; color: #5BAA59; }
    ul { margin: 8px 0 0 18px; }
    li { margin-bottom: 4px; font-weight: 600; }
    .signature { margin-top: 40px; text-align: right; color: #555; }
    .signature-line { margin-top: 32px; border-top: 1px solid #ccc; width: 180px; margin-left: auto; padding-top: 4px; }
  </style>
</head>
<body>
  <div class="header">
    <img src="${vm.logoUrl}" class="logo" alt="UKAG" onerror="this.outerHTML='<div class=\\'logo-fallback\\'>UKAG</div>'" />
    <div class="clinic-info">
      <h1>Infirmerie — Université Kofi Annan de Guinée</h1>
      <p>Nongo, Commune de Lambanyi — Conakry, Guinée</p>
      <p>Email : infirmerie@ukaguinee.org</p>
    </div>
  </div>
  <p class="doc-title">Ordonnance médicale</p>
  <div class="info-grid">
    <div><span class="label">Patient</span><strong>${escapeHtml(vm.patient)}</strong></div>
    <div><span class="label">Date</span>${escapeHtml(vm.date)}</div>
    <div><span class="label">Matricule</span>${escapeHtml(vm.matricule)}</div>
    <div><span class="label">Contact</span>${escapeHtml(vm.telephone)}</div>
    <div><span class="label">Sexe</span>${escapeHtml(vm.sexe)}</div>
    <div><span class="label">Âge</span>${escapeHtml(vm.age)}</div>
  </div>
  <div class="section">
    <h2>Motif & diagnostic</h2>
    <p><strong>Motif :</strong> ${escapeHtml(vm.motif)}</p>
    <p><strong>Diagnostic :</strong> ${escapeHtml(vm.diagnostic)}</p>
  </div>
  <div class="section">
    <h2>Prescription</h2>
    <ul>${listeTraitements}</ul>
    <p><strong>Quantité :</strong> ${escapeHtml(vm.quantite)}</p>
  </div>
  <div class="signature">
    <p><strong>Dr. ${escapeHtml(vm.medecin)}</strong></p>
    <div class="signature-line">Signature et cachet</div>
  </div>
</body>
</html>`;
}

function getAppBaseUrl(): string {
  const baseEl = document.querySelector('base');
  const baseHref = baseEl?.getAttribute('href') || '/';
  const origin = window.location.origin;
  const path = baseHref.startsWith('http') ? baseHref : `${origin}${baseHref}`;
  return path.endsWith('/') ? path : `${path}/`;
}

function formatTraitementsAvecQuantite(consult: Consultations): string[] {
  const lignes = parsePrescription(consult.traitement, consult.quantite);
  if (lignes[0]?.medicament === 'Aucune prescription') {
    return ['Aucune prescription'];
  }
  return lignes.map(l => `${l.medicament} — ${l.quantite} unité(s)`);
}

function formatDate(consult: Consultations): string {
  if (!consult.dateConsultation) return '—';
  const d = new Date(consult.dateConsultation);
  if (isNaN(d.getTime())) return consult.dateConsultation;
  return d.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function formatSexe(sexe?: string): string {
  if (!sexe) return '—';
  const s = sexe.toLowerCase();
  if (s === 'homme' || s === 'masculin' || s === 'm') return 'Homme';
  if (s === 'femme' || s === 'féminin' || s === 'feminin' || s === 'f') return 'Femme';
  return sexe;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
