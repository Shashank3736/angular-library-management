import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth.service';

/**
 * Guard to protect admin routes.
 * Redirects to /login if not logged in.
 * Redirects to / if logged in but not admin or staff.
 */
export const adminGuard: CanActivateFn = (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    // Check if user is logged in
    if (!authService.isLoggedIn()) {
        router.navigate(['/login']);
        return false;
    }

    // Check if user is admin or staff
    if (!authService.isAdmin() && !authService.isStaff()) {
        router.navigate(['/']);
        return false;
    }

    return true;
};
