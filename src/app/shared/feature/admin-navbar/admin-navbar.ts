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

    /** Computed user role helpers */
    private readonly isStaff = computed(() => this.authService.isStaff());

    /** Base path for the current portal */
    readonly basePath = computed(() => this.isStaff() ? '/staff' : '/admin');

    /** Dashboard link */
    readonly dashboardLink = this.basePath;

    /** Navigation links based on role */
    readonly navLinks = computed<NavLink[]>(() => {
        const prefix = this.basePath();
        return [
            { label: 'Dashboard', path: `${prefix}`, icon: '🏠' },
            { label: 'Book Management', path: `${prefix}/books`, icon: '📖' },
            { label: 'Borrowed Books', path: `${prefix}/borrowed-books`, icon: '📚' },
            { label: 'Members Management', path: `${prefix}/members`, icon: '👥' },
            { label: 'Reports & Analytics', path: `${prefix}/reports`, icon: '📊' },
            { label: 'Book Donations', path: `${prefix}/donations`, icon: '🎁' },
            { label: 'Manage Complaints', path: `${prefix}/complaints`, icon: '📋' },
            { label: 'Profile', path: `${prefix}/profile`, icon: '👤' },
        ];
    });

    /** Library name displayed in the navbar */
    readonly libraryName = computed(() => this.isStaff() ? 'Staff Portal' : 'Admin Portal');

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
