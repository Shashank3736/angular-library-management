import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';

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

type TimePeriod = 'daily' | 'weekly' | 'monthly';

@Component({
    selector: 'app-admin-dashboard',
    imports: [RouterLink, BaseChartDirective],
    templateUrl: './admin-dashboard.html',
    styleUrl: './admin-dashboard.css',
})
export class AdminDashboard {
    private readonly authService = inject(AuthService);

    readonly currentUser = computed(() => this.authService.currentUser());
    readonly selectedPeriod = signal<TimePeriod>('daily');

    // Statistics data that changes based on selected period
    readonly stats = computed<StatCard[]>(() => {
        const period = this.selectedPeriod();
        return [
            {
                title: 'Borrowed Books',
                value: period === 'daily' ? '45' : period === 'weekly' ? '312' : '1,234',
                description: period === 'daily' ? 'Today' : period === 'weekly' ? 'This Week' : 'This Month',
                icon: '📚',
                color: 'primary',
            },
            {
                title: 'Available Books',
                value: period === 'daily' ? '856' : period === 'weekly' ? '789' : '567',
                description: period === 'daily' ? 'Currently available' : period === 'weekly' ? 'Average this week' : 'Average this month',
                icon: '✅',
                color: 'success',
            },
            {
                title: 'Total Complaints',
                value: period === 'daily' ? '2' : period === 'weekly' ? '12' : '45',
                description: period === 'daily' ? 'Filed today' : period === 'weekly' ? 'This week' : 'This month',
                icon: '📋',
                color: 'warning',
            },
            {
                title: 'Pending Complaints',
                value: period === 'daily' ? '1' : period === 'weekly' ? '5' : '8',
                description: 'Awaiting response',
                icon: '⚠️',
                color: 'error',
            },
        ];
    });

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

    // Chart data
    readonly borrowedBooksChartData = computed<ChartConfiguration['data']>(() => {
        const period = this.selectedPeriod();
        if (period === 'daily') {
            return {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                datasets: [
                    {
                        label: 'Books Borrowed',
                        data: [12, 19, 15, 25, 22, 18, 45],
                        borderColor: 'rgb(99, 102, 241)',
                        backgroundColor: 'rgba(99, 102, 241, 0.1)',
                        tension: 0.4,
                        fill: true,
                    },
                ],
            };
        } else if (period === 'weekly') {
            return {
                labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
                datasets: [
                    {
                        label: 'Books Borrowed',
                        data: [156, 189, 145, 312],
                        borderColor: 'rgb(99, 102, 241)',
                        backgroundColor: 'rgba(99, 102, 241, 0.1)',
                        tension: 0.4,
                        fill: true,
                    },
                ],
            };
        } else {
            return {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [
                    {
                        label: 'Books Borrowed',
                        data: [950, 1100, 890, 1050, 1180, 1234],
                        borderColor: 'rgb(99, 102, 241)',
                        backgroundColor: 'rgba(99, 102, 241, 0.1)',
                        tension: 0.4,
                        fill: true,
                    },
                ],
            };
        }
    });

    readonly borrowedBooksChartOptions: ChartConfiguration['options'] = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'top',
            },
            tooltip: {
                mode: 'index',
                intersect: false,
            },
        },
        scales: {
            y: {
                beginAtZero: true,
            },
        },
    };

    readonly complaintsChartData: ChartConfiguration['data'] = {
        labels: ['Pending', 'In Progress', 'Resolved'],
        datasets: [
            {
                label: 'Complaints',
                data: [8, 12, 35],
                backgroundColor: [
                    'rgba(239, 68, 68, 0.8)',
                    'rgba(251, 191, 36, 0.8)',
                    'rgba(34, 197, 94, 0.8)',
                ],
                borderColor: [
                    'rgb(239, 68, 68)',
                    'rgb(251, 191, 36)',
                    'rgb(34, 197, 94)',
                ],
                borderWidth: 1,
            },
        ],
    };

    readonly complaintsChartOptions: ChartConfiguration['options'] = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'right',
            },
        },
    };

    selectPeriod(period: TimePeriod): void {
        this.selectedPeriod.set(period);
    }
}
