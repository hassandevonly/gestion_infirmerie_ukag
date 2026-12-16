import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs';
import { normalizeRole } from 'src/app/constants/role-permissions';
import { AuthService } from 'src/app/services/auth/auth.service';

export function roleAccessGuard(allowedRoles: string[]): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    return authService.getUserRole().pipe(
      take(1),
      map(role => {
        const normalized = normalizeRole(role);
        if (normalized && allowedRoles.includes(normalized)) {
          return true;
        }
        router.navigate(['/dashboard/home']);
        return false;
      })
    );
  };
}
