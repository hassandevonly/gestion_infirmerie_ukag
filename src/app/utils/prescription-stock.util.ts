import { PrescriptionLine } from 'src/app/models/consultations/prescription-line';
import { isMedicamentActif, Medicaments } from 'src/app/models/medicaments/medicaments';

export function findMedicamentByName(medicaments: Medicaments[], name: string): Medicaments | undefined {
  return medicaments.find(m => m.nom_commercial === name);
}

export function aggregatePrescriptionQuantities(lignes: PrescriptionLine[]): Map<string, number> {
  const totals = new Map<string, number>();
  lignes.forEach(l => {
    if (!l.medicament?.trim() || l.medicament === 'Aucune prescription') {
      return;
    }
    const qty = l.quantite > 0 ? l.quantite : 0;
    totals.set(l.medicament, (totals.get(l.medicament) || 0) + qty);
  });
  return totals;
}

export function maxQuantitePourLigne(
  medicaments: Medicaments[],
  lignes: PrescriptionLine[],
  index: number
): number {
  const ligne = lignes[index];
  if (!ligne?.medicament || ligne.medicament === 'Aucune prescription') {
    return 1;
  }

  const medoc = findMedicamentByName(medicaments, ligne.medicament);
  const stock = medoc?.quantite_dispo ?? 0;
  const utiliseAutresLignes = lignes.reduce((sum, l, i) => {
    if (i === index || l.medicament !== ligne.medicament) {
      return sum;
    }
    return sum + (l.quantite > 0 ? l.quantite : 0);
  }, 0);

  return Math.max(0, stock - utiliseAutresLignes);
}

export function medicamentStockDisponible(medicaments: Medicaments[], name: string): number {
  return findMedicamentByName(medicaments, name)?.quantite_dispo ?? 0;
}

export function validatePrescriptionStock(medicaments: Medicaments[], lignes: PrescriptionLine[]): string[] {
  const errors: string[] = [];
  aggregatePrescriptionQuantities(lignes).forEach((qty, name) => {
    const medoc = findMedicamentByName(medicaments, name);
    if (!medoc) {
      errors.push(`${name} : médicament introuvable.`);
      return;
    }
    if (!isMedicamentActif(medoc)) {
      errors.push(`${name} : médicament inactif.`);
      return;
    }
    const stock = medoc.quantite_dispo ?? 0;
    if (qty > stock) {
      errors.push(`${name} : stock insuffisant (${stock} disponible, ${qty} demandé).`);
    }
  });
  return errors;
}

export function computePrescriptionStockDelta(
  oldLignes: PrescriptionLine[],
  newLignes: PrescriptionLine[]
): Map<string, number> {
  const oldTotals = aggregatePrescriptionQuantities(oldLignes);
  const newTotals = aggregatePrescriptionQuantities(newLignes);
  const delta = new Map<string, number>();
  const names = new Set([...oldTotals.keys(), ...newTotals.keys()]);

  names.forEach(name => {
    const value = (newTotals.get(name) || 0) - (oldTotals.get(name) || 0);
    if (value !== 0) {
      delta.set(name, value);
    }
  });

  return delta;
}

export function validatePrescriptionDelta(medicaments: Medicaments[], delta: Map<string, number>): string[] {
  const errors: string[] = [];
  delta.forEach((qty, name) => {
    if (qty <= 0) {
      return;
    }
    const medoc = findMedicamentByName(medicaments, name);
    const stock = medoc?.quantite_dispo ?? 0;
    if (qty > stock) {
      errors.push(`${name} : stock insuffisant (${stock} disponible, ${qty} supplémentaire(s) demandé(s)).`);
    }
  });
  return errors;
}

export function prescriptionAffecteStock(lignes: PrescriptionLine[]): boolean {
  return lignes.some(l => l.medicament?.trim() && l.medicament !== 'Aucune prescription');
}
