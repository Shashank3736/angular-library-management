import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { FineApiService } from './api';
import { PaymentRecord, PaymentMethod } from './models';

@Component({
    selector: 'app-payment-history',
    standalone: true,
    imports: [CommonModule, DatePipe],
    templateUrl: './payment-history.html',
    styleUrl: './payment-history.css',
})
export class PaymentHistory implements OnInit {
    private readonly router = inject(Router);

    paymentHistory = signal<PaymentRecord[]>([]);
    isLoading = signal<boolean>(true);
    errorMessage = signal<string>('');

    // Payment method enum for template
    PaymentMethod = PaymentMethod;

    ngOnInit() {
        this.loadPaymentHistory();
    }

    /**
     * Load payment history from API
     */
    private loadPaymentHistory() {
        this.isLoading.set(true);
        this.errorMessage.set('');

        FineApiService.getPaymentHistory().subscribe({
            next: (history) => {
                this.paymentHistory.set(history);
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
    getPaymentMethodName(method: PaymentMethod): string {
        return method === PaymentMethod.CARD ? 'Credit/Debit Card' : 'UPI';
    }

    /**
     * Navigate back to fines page
     */
    goToFines() {
        this.router.navigate(['/fines']);
    }
}
