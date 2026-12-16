export interface PrescriptionLine {
  medicament: string;
  quantite: number;
}

export function serializePrescription(lignes: PrescriptionLine[]): { traitement: string; quantite: string } {
  if (!lignes?.length) {
    return { traitement: 'Aucune prescription', quantite: '0' };
  }

  if (lignes.some(l => l.medicament === 'Aucune prescription')) {
    return { traitement: 'Aucune prescription', quantite: '0' };
  }

  const valides = lignes.filter(l => l.medicament?.trim());
  if (!valides.length) {
    return { traitement: 'Aucune prescription', quantite: '0' };
  }

  return {
    traitement: valides.map(l => l.medicament.trim()).join(', '),
    quantite: valides.map(l => String(l.quantite > 0 ? l.quantite : 1)).join(', ')
  };
}

export function parsePrescription(traitement?: string | string[], quantite?: string): PrescriptionLine[] {
  if (!traitement || traitement === 'Aucune prescription') {
    return [{ medicament: 'Aucune prescription', quantite: 0 }];
  }

  const noms = Array.isArray(traitement)
    ? traitement.map(t => t.trim()).filter(Boolean)
    : traitement.split(/[,;]/).map(t => t.trim()).filter(Boolean);

  if (!noms.length) {
    return [{ medicament: '', quantite: 1 }];
  }

  const quantites = (quantite || '')
    .split(/[,;]/)
    .map(q => parseInt(q.trim(), 10))
    .filter((_, i) => i < noms.length);

  return noms.map((medicament, i) => ({
    medicament,
    quantite: quantites[i] > 0 ? quantites[i] : 1
  }));
}

export function formatPrescriptionDisplay(traitement?: string | string[], quantite?: string): string {
  const lignes = parsePrescription(traitement, quantite);
  if (lignes[0]?.medicament === 'Aucune prescription') {
    return 'Aucune prescription';
  }
  return lignes
    .map(l => `${l.medicament} × ${l.quantite}`)
    .join(', ');
}
