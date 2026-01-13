import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';

interface StatCard {
    title: string;
    value: string;
    description: string;
    icon: string;
    color: string;
}

interface QuickAction {
    title: string;
    description: string;
    path: string;
    icon: string;
}

@Component({
    selector: 'app-admin-dashboard',
    imports: [RouterLink],
    templateUrl: './admin-dashboard.html',
    styleUrl: './admin-dashboard.css',
})
export class AdminDashboard {
    private readonly authService = inject(AuthService);

    readonly currentUser = computed(() => this.authService.currentUser());

    readonly stats: StatCard[] = [
        {
            title: 'Total Books',
            value: '1,234',
            description: '+12% from last month',
            icon: '📚',
            color: 'primary',
        },
        {
            title: 'Active Members',
            value: '567',
            description: '+5% from last month',
            icon: '👥',
            color: 'success',
        },
        {
            title: 'Pending Complaints',
            value: '8',
            description: '2 new today',
            icon: '⚠️',
            color: 'warning',
        },
        {
            title: 'Overdue Books',
            value: '23',
            description: 'Requires attention',
            icon: '🔔',
            color: 'error',
        },
    ];

    readonly quickActions: QuickAction[] = [
        {
            title: 'Manage Books',
            description: 'Add, edit, or delete books from the library',
            path: '/admin/books',
            icon: '📖',
        },
        {
            title: 'Manage Members',
            description: 'View and manage library members',
            path: '/admin/members',
            icon: '👤',
        },
        {
            title: 'View Complaints',
            description: 'Review and respond to member complaints',
            path: '/admin/complaints',
            icon: '📋',
        },
        {
            title: 'Generate Reports',
            description: 'View analytics and generate reports',
            path: '/admin/reports',
            icon: '📊',
        },
    ];
}
