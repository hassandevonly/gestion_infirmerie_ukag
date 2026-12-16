import { Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { Consultations } from 'src/app/models/consultations/consultations';
import { ApiService } from 'src/app/services/api/api.service';
import Swal from 'sweetalert2';

@Injectable({ providedIn: 'root' })
export class ConsultationService {
  constructor(private api: ApiService) {}

  getAllConsultations(): Observable<Consultations[]> {
    return this.api.get<Consultations[]>('/consultations');
  }

  async addConsultation(consultation: Consultations): Promise<void> {
    try {
      await firstValueFrom(this.api.post('/consultations', consultation));
      await Swal.fire({
        icon: 'success',
        title: 'Succès',
        text: 'Consultation ajoutée avec succès',
        timer: 1500,
        showConfirmButton: false
      });
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Erreur lors de l\'ajout de la consultation',
        confirmButtonText: 'OK'
      });
      throw error;
    }
  }

  getConsultationById(id: string): Observable<Consultations | null> {
    return this.api.get<Consultations | null>(`/consultations/${id}`);
  }

  async updateConsultation(id: string, value: Consultations): Promise<void> {
    try {
      await firstValueFrom(this.api.put(`/consultations/${id}`, value));
      await Swal.fire({
        icon: 'success',
        title: 'Succès',
        text: 'Consultation mise à jour avec succès',
        timer: 1500,
        showConfirmButton: false
      });
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Erreur lors de la mise à jour de la consultation',
        confirmButtonText: 'OK'
      });
      throw error;
    }
  }

  async deleteConsultation(id: string): Promise<void> {
    const result = await Swal.fire({
      title: 'Êtes-vous sûr ?',
      text: 'Cette action est irréversible !',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Oui, supprimer!',
      cancelButtonText: 'Annuler'
    });
    if (!result.isConfirmed) {
      return;
    }
    await firstValueFrom(this.api.delete(`/consultations/${id}`));
    await Swal.fire({
      icon: 'success',
      title: 'Supprimé !',
      text: 'La consultation a été supprimée.',
      timer: 1500,
      showConfirmButton: false
    });
  }
}
