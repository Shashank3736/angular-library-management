import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FineApiService } from './api';
import { PaymentReceipt, PaymentMethod } from './models';
import { AuthService } from '../../auth/auth.service';

@Component({
    selector: 'app-payment-receipt',
    standalone: true,
    imports: [CommonModule, DatePipe],
    templateUrl: './payment-receipt.html',
    styleUrl: './payment-receipt.css',
})
export class PaymentReceiptComponent implements OnInit {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly authService = inject(AuthService);

    receipt = signal<PaymentReceipt | null>(null);
    isLoading = signal<boolean>(true);
    errorMessage = signal<string>('');

    // Payment method enum for template
    PaymentMethod = PaymentMethod;

    ngOnInit() {
        const paymentId = this.route.snapshot.paramMap.get('paymentId');
        if (paymentId) {
            this.loadReceipt(paymentId);
        } else {
            this.errorMessage.set('Invalid payment ID');
            this.isLoading.set(false);
        }
    }

    /**
     * Load receipt from API
     */
    private loadReceipt(paymentId: string) {
        this.isLoading.set(true);
        this.errorMessage.set('');

        const user = this.authService.currentUser();
        const mobileNumber = user ? `${user.countryCode} ${user.mobileNumber}` : '';

        FineApiService.generateReceipt(paymentId, mobileNumber).subscribe({
            next: (receipt) => {
                if (receipt) {
                    this.receipt.set(receipt);
                } else {
                    this.errorMessage.set('Receipt not found.');
                }
                this.isLoading.set(false);
            },
            error: (err) => {
                console.error('Error loading receipt:', err);
                this.errorMessage.set('Failed to load receipt. Please try again.');
                this.isLoading.set(false);
            }
        });
    }

    /**
     * Download receipt as PDF (simulated)
     */
    downloadReceipt() {
        const receipt = this.receipt();
        if (!receipt) return;

        // In a real app, this would generate and download a PDF
        // For now, we'll just print the receipt
        window.print();

        console.log('Receipt download requested:', receipt);
    }

    /**
     * Email receipt (simulated)
     */
    emailReceipt() {
        const receipt = this.receipt();
        if (!receipt) return;

        // In a real app, this would send an email via backend
        console.log('Email receipt requested to:', receipt.userEmail);
        console.log('Receipt data:', receipt);

        alert(`Receipt has been sent to ${receipt.userEmail} (simulated)`);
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
     * Navigate back
     */
    goBack() {
        this.router.navigate(['/payment-history']);
    }

    /**
     * Navigate to fines page
     */
    goToFines() {
        this.router.navigate(['/fines']);
    }
}
