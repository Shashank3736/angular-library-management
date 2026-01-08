import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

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
  /** Navigation links displayed in the navbar */
  readonly navLinks: NavLink[] = [
    { label: 'Home', path: '/' },
    { label: 'Search', path: '/search' },
    { label: 'About Us', path: '/about' },
  ];

  /** Library name displayed in the navbar */
  readonly libraryName = 'Library Management';

  /** Current user state - null means not logged in */
  readonly currentUser = signal<{ name: string } | null>(null);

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
