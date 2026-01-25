import { Component, computed, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';
import { AdminDashboardService } from '../../books/api';
import { DashboardStats } from '../../books/models';
import { Subscription } from 'rxjs';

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
    imports: [CommonModule, RouterLink, DecimalPipe],
    templateUrl: './admin-dashboard.html',
    styleUrl: './admin-dashboard.css',
})
export class AdminDashboard implements OnInit, OnDestroy {
    private readonly authService = inject(AuthService);
    private readonly dashboardService = inject(AdminDashboardService);

    readonly currentUser = computed(() => this.authService.currentUser());

    // Real-time statistics from backend
    dashboardData = signal<DashboardStats | null>(null);
    private statsSubscription?: Subscription;

    readonly stats = computed<StatCard[]>(() => {
        const data = this.dashboardData();
        if (!data) return [];

        return [
            {
                title: 'Books Borrowed',
                value: data.activeLoans.toLocaleString(),
                description: 'Total currently out',
                icon: '📚',
                color: 'primary',
            },
            {
                title: 'Available Books',
                value: data.availableCopies.toLocaleString(),
                description: 'Total in library',
                icon: '✅',
                color: 'success',
            },
            {
                title: 'Pending Donations',
                value: data.pendingDonations.toLocaleString(),
                description: 'Awaiting review',
                icon: '🎁',
                color: 'warning',
            },
            {
                title: 'Escalated Complaints',
                value: data.escalatedComplaints.toLocaleString(),
                description: 'Action required by you',
                icon: '⚠️',
                color: 'error',
            },
        ];
    });

    readonly quickActions: QuickAction[] = [
        {
            title: 'Manage Books',
            description: 'Add, edit, or delete books',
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
            title: 'Process Donations',
            description: 'Review and approve donations',
            path: '/admin/donations',
            icon: '🎁',
        },
        {
            title: 'Handle Complaints',
            description: 'Respond to member issues',
            path: '/admin/complaints',
            icon: '📋',
        },
    ];

    ngOnInit() {
        this.fetchStats();
    }

    ngOnDestroy() {
        this.statsSubscription?.unsubscribe();
    }

    fetchStats() {
        this.statsSubscription = this.dashboardService.getStats().subscribe({
            next: (data) => {
                this.dashboardData.set(data);
            },
            error: (err) => console.error('Error fetching dashboard stats:', err)
        });
    }
}
