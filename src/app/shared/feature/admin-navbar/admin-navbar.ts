import { Component, inject, signal, computed } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';
import { Router } from '@angular/router';

interface NavLink {
    label: string;
    path: string;
    icon?: string;
}

@Component({
    selector: 'app-admin-navbar',
    imports: [RouterLink, RouterLinkActive],
    templateUrl: './admin-navbar.html',
    styleUrl: './admin-navbar.css',
})
export class AdminNavbar {
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);

    readonly navLinks: NavLink[] = [
        { label: 'Dashboard', path: '/admin' },
        { label: 'Manage Books', path: '/admin/books' },
        { label: 'Manage Members', path: '/admin/members' },
        { label: 'View Complaints', path: '/admin/complaints' },
        { label: 'Reports', path: '/admin/reports' },
    ];

    /** Library name displayed in the navbar */
    readonly libraryName = 'Admin Portal';

    /** Current user from AuthService */
    readonly currentUser = computed(() => this.authService.currentUser());

    /** Controls mobile menu visibility */
    readonly isMobileMenuOpen = signal(false);

    /** Get user initials for avatar */
    getUserInitials(): string {
        const user = this.currentUser();
        if (!user) return '';

        const names = user.name.trim().split(' ');
        if (names.length >= 2) {
            return (names[0][0] + names[names.length - 1][0]).toUpperCase();
        }
        return names[0].substring(0, 2).toUpperCase();
    }

    /** Toggle mobile menu */
    toggleMobileMenu(): void {
        this.isMobileMenuOpen.update(open => !open);
    }

    /** Handle logout */
    onLogout(): void {
        this.authService.logout();
        this.router.navigate(['/login']);
    }
}
