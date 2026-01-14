import { Component, inject, signal, computed } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';

interface NavLink {
  label: string;
  path: string;
  icon?: string;
}

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  private readonly authService = inject(AuthService);

  readonly navLinks: NavLink[] = [
    { label: 'Home', path: '/' },
    { label: 'View Books', path: '/books' },
    { label: 'Borrowed And Returned Books', path: '/reservations' },
    { label: 'Fines', path: '/fines' },
    { label: 'Payment History', path: '/payment-history' },
    { label: 'Donate Books', path: '/donate' },
    { label: 'Register Complaint', path: '/complaints' },
  ];

  /** Library name displayed in the navbar */
  readonly libraryName = 'Library Management';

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
}

