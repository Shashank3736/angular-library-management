import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { ApiPaymentRecord, ApiResponse, PaymentMethod } from './models';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../auth/auth.service';

@Component({
    selector: 'app-payment-history',
    standalone: true,
    imports: [CommonModule, DatePipe],
    templateUrl: './payment-history.html',
    styleUrl: './payment-history.css',
})
export class PaymentHistory implements OnInit {
    private readonly router = inject(Router);
    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);

    paymentHistory = signal<ApiPaymentRecord[]>([]);
    isLoading = signal<boolean>(true);
    errorMessage = signal<string>('');

    // Payment method enum for template
    PaymentMethod = PaymentMethod;

    ngOnInit() {
        this.loadPaymentHistory();
    }

    /**
     * Get HTTP headers with authorization token
     */
    private getHeaders(): HttpHeaders {
        const token = this.authService.getToken();
        return new HttpHeaders({
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        });
    }

    /**
     * Load payment history from API
     */
    private loadPaymentHistory() {
        this.isLoading.set(true);
        this.errorMessage.set('');

        this.http.get<ApiResponse<ApiPaymentRecord[]>>(
            `${environment.apiBaseUrl}/payment-history`,
            { headers: this.getHeaders() }
        ).subscribe({
            next: (response) => {
                this.paymentHistory.set(response.data || []);
                this.isLoading.set(false);
            },
            error: (err) => {
                console.error('Error loading payment history:', err);
                this.errorMessage.set('Failed to load payment history. Please try again.');
                this.isLoading.set(false);
            }
        });
    }

    /**
     * View receipt for a payment
     */
    viewReceipt(paymentId: string) {
        this.router.navigate(['/payment-receipt', paymentId]);
    }

    /**
     * Format currency for display
     */
    formatCurrency(amount: number): string {
        return `₹${amount}`;
    }

    /**
     * Get payment method display name
     */
    getPaymentMethodName(method: string): string {
        switch (method) {
            case 'CARD':
                return 'Credit/Debit Card';
            case 'UPI':
                return 'UPI';
            case 'ONLINE':
                return 'Online Payment';
            default:
                return method;
        }
    }

    /**
     * Navigate back to fines page
     */
    goToFines() {
        this.router.navigate(['/fines']);
    }
}
