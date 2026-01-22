import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth.service';

/**
 * Guard to protect authenticated routes.
 * Redirects to /login if user is not logged in.
 */
export const authGuard: CanActivateFn = (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    // Check if user is logged in
    if (!authService.isAuthenticated()) {
        router.navigate(['/login']);
        return false;
    }

    return true;
};
