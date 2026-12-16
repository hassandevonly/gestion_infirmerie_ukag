import { Consultations } from 'src/app/models/consultations/consultations';
import { formatPrescriptionDisplay } from 'src/app/models/consultations/prescription-line';
import { exportToCsv } from './export.util';

export const CONSULTATION_EXPORT_HEADERS = [
  'ID',
  'Nom',
  'Prénom',
  'Nom complet',
  'Matricule',
  'Âge',
  'Type de patient',
  'Sexe',
  'Téléphone patient',
  'Motif de consultation',
  'Date de consultation',
  'Heure de consultation',
  'Diagnostic',
  'Médicaments prescrits',
  'Quantités prescription',
  'Prescription détaillée',
  'Praticien',
  'Nom du médecin',
  'Contact praticien',
  'Email praticien'
];

const HANDLED_RECORD_KEYS = new Set([
  'id',
  'nom',
  'prenom',
  'matricule',
  'age',
  'typePatient',
  'sexe',
  'genre',
  'telephone',
  'motif',
  'dateConsultation',
  'heureConsultation',
  'diagnostic',
  'traitement',
  'quantite',
  'praticien',
  'nom_medecin',
  'contact',
  'email'
]);

type ConsultationRecord = Consultations & Record<string, unknown>;

function asRecord(c: Consultations): ConsultationRecord {
  return c as ConsultationRecord;
}

function cell(value: unknown): string {
  if (value == null) {
    return '';
  }
  if (Array.isArray(value)) {
    return value.map(v => String(v ?? '')).filter(Boolean).join(', ');
  }
  return String(value);
}

function getSexe(c: ConsultationRecord): string {
  return cell(c.sexe || c['genre']);
}

function getTraitementBrut(c: ConsultationRecord): string {
  const traitement = c.traitement;
  if (!traitement || traitement === 'Aucune prescription') {
    return '';
  }
  return cell(traitement);
}

function getPrescriptionDetaillee(c: ConsultationRecord): string {
  const traitement = Array.isArray(c.traitement)
    ? c.traitement.join(', ')
    : c.traitement;

  return formatPrescriptionDisplay(traitement, c.quantite) || getTraitementBrut(c);
}

export function getConsultationExportHeaders(data: Consultations[]): string[] {
  const extraKeys = new Set<string>();
  data.map(asRecord).forEach(c => {
    Object.keys(c).forEach(key => {
      if (!HANDLED_RECORD_KEYS.has(key)) {
        extraKeys.add(key);
      }
    });
  });
  return [...CONSULTATION_EXPORT_HEADERS, ...[...extraKeys].sort()];
}

export function buildConsultationExportRow(
  c: Consultations,
  extraHeaders: string[] = []
): string[] {
  const record = asRecord(c);
  const nom = cell(record.nom);
  const prenom = cell(record.prenom);

  const base = [
    cell(record.id),
    nom,
    prenom,
    `${prenom} ${nom}`.trim(),
    cell(record.matricule),
    record.age != null ? String(record.age) : '',
    cell(record.typePatient),
    getSexe(record),
    cell(record.telephone),
    cell(record.motif),
    cell(record.dateConsultation),
    cell(record.heureConsultation),
    cell(record.diagnostic),
    getTraitementBrut(record),
    cell(record.quantite),
    getPrescriptionDetaillee(record),
    cell(record.praticien),
    cell(record.nom_medecin),
    cell(record.contact),
    cell(record.email)
  ];

  return [...base, ...extraHeaders.map(key => cell(record[key]))];
}

export function exportConsultationsExcel(
  data: Consultations[],
  filenamePrefix = 'consultations-ukag'
): void {
  const headers = getConsultationExportHeaders(data);
  const extraHeaders = headers.slice(CONSULTATION_EXPORT_HEADERS.length);
  const date = new Date().toISOString().substring(0, 10);

  exportToCsv(
    `${filenamePrefix}-${date}.xls`,
    headers,
    data.map(c => buildConsultationExportRow(c, extraHeaders))
  );
}
