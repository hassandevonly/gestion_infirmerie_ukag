import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { AuthService } from 'src/app/services/auth/auth.service';

@Injectable({ providedIn: 'root' })
export class FirebaseUserResolverService implements Resolve<{ uid: string } | null> {
  constructor(private authService: AuthService) {}

  resolve(): { uid: string } | null {
    const uid = this.authService.currentUid();
    return uid ? { uid } : null;
  }
}
