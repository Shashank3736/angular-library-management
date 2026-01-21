import { Component, inject, computed } from '@angular/core';
import { AuthService } from '../auth/auth.service';

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [],
    templateUrl: './home.html',
    styleUrl: './home.css',
})
export class Home {
    private readonly authService = inject(AuthService);

    /** Get member name from authenticated user or default */
    readonly memberName = computed(() => this.authService.currentUser()?.name ?? 'Guest');
}


