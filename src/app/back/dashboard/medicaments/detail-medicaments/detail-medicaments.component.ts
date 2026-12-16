import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { first } from 'rxjs';
import { canManageMedicaments } from 'src/app/constants/role-permissions';
import { Medicaments } from 'src/app/models/medicaments/medicaments';
import { AuthService } from 'src/app/services/auth/auth.service';
import { MedicamentsService } from 'src/app/services/medicaments/medicaments.service';

@Component({
  selector: 'app-detail-medicaments',
  templateUrl: './detail-medicaments.component.html',
  styleUrls: ['./detail-medicaments.component.scss']
})
export class DetailMedicamentsComponent implements OnInit {
  realtimeData!: Medicaments | null;
  role: string | null = null;
  readonly canManageMedicaments = canManageMedicaments;

  constructor(
    private medicamentService: MedicamentsService,
    private router: ActivatedRoute,
    private authService: AuthService
  ) {
    this.router.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.medicamentService.getMedicamentById(id).subscribe(data => {
          this.realtimeData = data;
        });
      }
    });
  }

  ngOnInit(): void {
    this.authService.getUserRole().pipe(first()).subscribe(role => this.role = role);
  }
}
