import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminDashboardService } from '../../books/api';
import { DashboardStats } from '../../books/models';

@Component({
    selector: 'app-reports-analytics',
    imports: [CommonModule, RouterLink],
    templateUrl: './reports-analytics.html',
    styleUrl: './reports-analytics.css',
})
export class ReportsAnalytics implements OnInit {
    private readonly dashboardService = inject(AdminDashboardService);
    
    stats: DashboardStats | null = null;
    isLoading = false;

    ngOnInit() {
        this.loadStats();
    }

    loadStats() {
        this.isLoading = true;
        this.dashboardService.getStats().subscribe({
            next: (data) => {
                this.stats = data;
                this.isLoading = false;
            },
            error: (err) => {
                console.error('Error loading stats:', err);
                this.isLoading = false;
            }
        });
    }

    formatCurrency(amount: number): string {
        return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
}
