import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FineService } from './fine.service';
import { ApiFine, PaymentMethod } from './models';
import { AuthService } from '../../auth/auth.service';

@Component({
    selector: 'app-fines',
    standalone: true,
    imports: [CommonModule, FormsModule, DatePipe],
    templateUrl: './fines.html',
    styleUrl: './fines.css',
})
export class Fines implements OnInit {
    private readonly authService = inject(AuthService);
    private readonly fineService = inject(FineService);
    private readonly router = inject(Router);

    // Signals for reactive state management
    fines = signal<ApiFine[]>([]); // Stores all fines (paid and unpaid)

    // Computed signals for filtered lists
    unpaidFines = computed(() => this.fines().filter(f => !f.paid));
    paidFines = computed(() => this.fines().filter(f => f.paid));
    isLoading = signal<boolean>(true);
    isProcessingPayment = signal<boolean>(false);
    selectedPaymentMethod = signal<PaymentMethod>(PaymentMethod.CARD);
    errorMessage = signal<string>('');
    successMessage = signal<string>('');

    // Card payment details signals
    cardNumber = signal<string>('');
    cardholderName = signal<string>('');
    expiryMonth = signal<string>('');
    expiryYear = signal<string>('');
    cvv = signal<string>('');

    // UPI payment details signals
    upiId = signal<string>('');

    // Form validation errors
    formErrors = signal<{ [key: string]: string }>({});

    // Computed values
    totalFineAmount = computed(() => {
        return this.unpaidFines().reduce((sum, fine) => sum + fine.amount, 0);
    });

    hasUnpaidFines = computed(() => this.unpaidFines().length > 0);
    hasPaidFines = computed(() => this.paidFines().length > 0);

    // Check if payment form is valid
    isPaymentFormValid = computed(() => {
        if (this.selectedPaymentMethod() === PaymentMethod.CARD) {
            return this.isCardFormValid();
        } else {
            return this.isUpiFormValid();
        }
    });

    // Payment method enum for template access
    PaymentMethod = PaymentMethod;

    // Generate years for expiry dropdown (current year + 10 years)
    expiryYears = Array.from({ length: 11 }, (_, i) => {
        const year = new Date().getFullYear() + i;
        return year.toString().slice(-2);
    });

    // Months for expiry dropdown
    expiryMonths = Array.from({ length: 12 }, (_, i) => {
        return (i + 1).toString().padStart(2, '0');
    });

    ngOnInit() {
        // Debug: Check current user role
        const user = this.authService.currentUser();
        console.log('Current User used for Fines API:', user);
        console.log('User Role:', user?.role);

        this.loadFines();
    }

    /**
     * Load fines from API
     */
    private loadFines() {
        this.isLoading.set(true);
        this.errorMessage.set('');

        this.fineService.getMyFines().subscribe({
            next: (fines) => {
                this.fines.set(fines);
                this.isLoading.set(false);
            },
            error: (err) => {
                console.error('Error loading fines:', err);
                const msg = err.error?.message || 'Failed to load fines. Please try again.';
                this.errorMessage.set(msg);
                this.isLoading.set(false);
            }
        });
    }

    /**
     * Handle payment method selection
     */
    selectPaymentMethod(method: PaymentMethod) {
        this.selectedPaymentMethod.set(method);
        // Clear form errors when switching methods
        this.formErrors.set({});
    }

    /**
     * Validate card payment form
     */
    private isCardFormValid(): boolean {
        const cardNum = this.cardNumber().replace(/\s/g, '');
        const name = this.cardholderName().trim();
        const month = this.expiryMonth();
        const year = this.expiryYear();
        const cvvNum = this.cvv();

        return (
            cardNum.length >= 13 &&
            cardNum.length <= 19 &&
            /^\d+$/.test(cardNum) &&
            name.length >= 2 &&
            month !== '' &&
            year !== '' &&
            cvvNum.length >= 3 &&
            cvvNum.length <= 4 &&
            /^\d+$/.test(cvvNum)
        );
    }

    /**
     * Validate UPI payment form
     */
    private isUpiFormValid(): boolean {
        const upi = this.upiId().trim();
        // UPI ID format: username@bankname
        return upi.length >= 3 && upi.includes('@');
    }

    /**
     * Validate and set form errors
     */
    private validateForm(): boolean {
        const errors: { [key: string]: string } = {};

        if (this.selectedPaymentMethod() === PaymentMethod.CARD) {
            const cardNum = this.cardNumber().replace(/\s/g, '');
            const name = this.cardholderName().trim();
            const month = this.expiryMonth();
            const year = this.expiryYear();
            const cvvNum = this.cvv();

            if (!cardNum || cardNum.length < 13 || !/^\d+$/.test(cardNum)) {
                errors['cardNumber'] = 'Please enter a valid card number';
            }
            if (!name || name.length < 2) {
                errors['cardholderName'] = 'Please enter the cardholder name';
            }
            if (!month || !year) {
                errors['expiry'] = 'Please select expiry date';
            }
            if (!cvvNum || cvvNum.length < 3 || !/^\d+$/.test(cvvNum)) {
                errors['cvv'] = 'Please enter a valid CVV';
            }
        } else {
            const upi = this.upiId().trim();
            if (!upi || !upi.includes('@')) {
                errors['upiId'] = 'Please enter a valid UPI ID (e.g., yourname@upi)';
            }
        }

        this.formErrors.set(errors);
        return Object.keys(errors).length === 0;
    }

    /**
     * Format card number with spaces
     */
    formatCardNumber(event: Event) {
        const input = event.target as HTMLInputElement;
        let value = input.value.replace(/\s/g, '').replace(/\D/g, '');
        value = value.substring(0, 16);
        // Add space every 4 digits
        const formatted = value.replace(/(\d{4})(?=\d)/g, '$1 ');
        this.cardNumber.set(formatted);
    }

    /**
     * Process payment for all fines
     */
    processPayment() {
        const user = this.authService.currentUser();
        if (!user) {
            this.errorMessage.set('You must be logged in to make a payment.');
            return;
        }

        if (!this.hasUnpaidFines()) {
            return;
        }

        // Validate payment form (frontend only - backend doesn't use these)
        if (!this.validateForm()) {
            return;
        }

        this.isProcessingPayment.set(true);
        this.errorMessage.set('');
        this.successMessage.set('');

        // Call backend API to pay all unpaid fines
        this.fineService.payAllFines(this.unpaidFines()).subscribe({
            next: (result) => {
                this.isProcessingPayment.set(false);

                if (result.success) {
                    this.successMessage.set(result.message);
                    // Clear the fines list
                    this.fines.set([]);
                    // Clear payment form
                    this.clearPaymentForm();
                } else {
                    this.errorMessage.set(result.message);
                }
            },
            error: (err) => {
                console.error('Payment processing error:', err);
                this.errorMessage.set('Payment processing failed. Please try again.');
                this.isProcessingPayment.set(false);
            }
        });
    }

    /**
     * Clear payment form fields
     */
    private clearPaymentForm() {
        this.cardNumber.set('');
        this.cardholderName.set('');
        this.expiryMonth.set('');
        this.expiryYear.set('');
        this.cvv.set('');
        this.upiId.set('');
        this.formErrors.set({});
    }

    /**
     * Format currency for display
     */
    formatCurrency(amount: number): string {
        return `₹${amount}`;
    }

    /**
     * Navigate to books page
     */
    goToBooks() {
        this.router.navigate(['/books']);
    }
}
