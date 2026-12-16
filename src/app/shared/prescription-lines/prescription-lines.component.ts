import { Component, forwardRef, Input, OnInit } from '@angular/core';
import {
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
  AbstractControl
} from '@angular/forms';
import { Medicaments } from 'src/app/models/medicaments/medicaments';
import { PrescriptionLine } from 'src/app/models/consultations/prescription-line';
import {
  maxQuantitePourLigne,
  medicamentStockDisponible,
  validatePrescriptionStock
} from 'src/app/utils/prescription-stock.util';

@Component({
  selector: 'app-prescription-lines',
  templateUrl: './prescription-lines.component.html',
  styleUrls: ['./prescription-lines.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PrescriptionLinesComponent),
      multi: true
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => PrescriptionLinesComponent),
      multi: true
    }
  ]
})
export class PrescriptionLinesComponent implements ControlValueAccessor, Validator, OnInit {
  @Input() medicaments: Medicaments[] = [];

  lignes: PrescriptionLine[] = [{ medicament: '', quantite: 1 }];
  disabled = false;

  private onChange: (value: PrescriptionLine[]) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  ngOnInit(): void {
    if (!this.lignes.length) {
      this.lignes = [{ medicament: '', quantite: 1 }];
    }
  }

  writeValue(value: PrescriptionLine[] | null): void {
    this.lignes = value?.length
      ? value.map(l => ({ medicament: l.medicament || '', quantite: l.quantite > 0 ? l.quantite : 1 }))
      : [{ medicament: '', quantite: 1 }];
    this.ajusterQuantitesAuStock();
  }

  registerOnChange(fn: (value: PrescriptionLine[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  validate(_control: AbstractControl): ValidationErrors | null {
    if (!this.lignes.length) {
      return { prescriptionRequired: true };
    }
    if (this.lignes.some(l => l.medicament === 'Aucune prescription')) {
      return null;
    }
    const valides = this.lignes.filter(l => l.medicament?.trim());
    if (!valides.length) {
      return { prescriptionRequired: true };
    }
    if (valides.some(l => !l.quantite || l.quantite < 1)) {
      return { prescriptionQuantite: true };
    }
    if (validatePrescriptionStock(this.medicaments, this.lignes).length) {
      return { stockInsuffisant: true };
    }
    return null;
  }

  onLigneChange(): void {
    if (this.lignes.some(l => l.medicament === 'Aucune prescription')) {
      this.lignes = [{ medicament: 'Aucune prescription', quantite: 0 }];
    } else {
      this.ajusterQuantitesAuStock();
    }
    this.emit();
  }

  ajouterLigne(): void {
    if (!this.peutAjouter()) return;
    this.lignes = [...this.lignes, { medicament: '', quantite: 1 }];
    this.emit();
  }

  supprimerLigne(index: number): void {
    if (this.lignes.length <= 1) {
      this.lignes = [{ medicament: '', quantite: 1 }];
    } else {
      this.lignes = this.lignes.filter((_, i) => i !== index);
    }
    this.ajusterQuantitesAuStock();
    this.emit();
  }

  peutAjouter(): boolean {
    if (this.disabled) return false;
    if (this.lignes.some(l => l.medicament === 'Aucune prescription')) return false;
    const derniere = this.lignes[this.lignes.length - 1];
    return !!derniere?.medicament?.trim();
  }

  afficherQuantite(ligne: PrescriptionLine): boolean {
    return !!ligne.medicament && ligne.medicament !== 'Aucune prescription';
  }

  medicamentDejaChoisi(nom: string | undefined, index: number): boolean {
    if (!nom) return false;
    return this.lignes.some((l, i) => i !== index && l.medicament === nom);
  }

  medicamentIndisponible(nom: string | undefined, index: number): boolean {
    if (!nom) return false;
    return medicamentStockDisponible(this.medicaments, nom) <= 0 || this.medicamentDejaChoisi(nom, index);
  }

  maxQuantite(index: number): number {
    return maxQuantitePourLigne(this.medicaments, this.lignes, index);
  }

  libelleStock(index: number): string {
    const max = this.maxQuantite(index);
    if (!this.lignes[index]?.medicament || this.lignes[index].medicament === 'Aucune prescription') {
      return '';
    }
    return max > 0 ? `${max} dispo` : 'Rupture';
  }

  private ajusterQuantitesAuStock(): void {
    this.lignes.forEach((ligne, index) => {
      if (!this.afficherQuantite(ligne)) {
        return;
      }
      const max = this.maxQuantite(index);
      if (max <= 0) {
        ligne.quantite = 1;
        return;
      }
      if (!ligne.quantite || ligne.quantite < 1) {
        ligne.quantite = 1;
      }
      if (ligne.quantite > max) {
        ligne.quantite = max;
      }
    });
  }

  private emit(): void {
    this.onChange(this.lignes.map(l => ({ ...l })));
    this.onTouched();
  }
}
