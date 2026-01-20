import { Component, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';

@Component({
    selector: 'app-admin-profile',
    imports: [RouterLink],
    templateUrl: './admin-profile.html',
    styleUrl: './admin-profile.css',
})
export class AdminProfile {
    private readonly authService = inject(AuthService);

    readonly currentUser = computed(() => this.authService.currentUser());

    // Placeholder: Future implementation will include
    // - View admin details
    // - Edit profile information
    // - Change password
    // - Logout functionality
}
