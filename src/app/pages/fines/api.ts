import { Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';
import { ApiPaymentRecord, ApiResponse, Fine, FineStatus, OverdueBook, PaymentMethod, PaymentRecord, PaymentReceipt, PaymentResult } from './models';
import { BookApiService } from '../books/api';
import { AvailabilityStatus } from '../books/models';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../auth/auth.service';

const FINE_PER_DAY = 5; // ₹5 per day
const BORROWING_PERIOD_DAYS = 14; // 14 days borrowing period

/**
 * Mock fine data - simulating overdue books for demonstration
 * In a real app, this would come from the backend
 */
let MOCK_FINES: Fine[] = [
    {
        fineId: 'F001',
        bookId: 'B001',
        bookTitle: 'The Great Gatsby',
        bookAuthor: 'F. Scott Fitzgerald',
        borrowedDate: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(), // 20 days ago
        dueDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(), // 6 days overdue
        daysOverdue: 6,
        fineAmount: 30, // ₹30 (6 days × ₹5)
        status: FineStatus.UNPAID
    },
    {
        fineId: 'F002',
        bookId: 'B004',
        bookTitle: 'Pride and Prejudice',
        bookAuthor: 'Jane Austen',
        borrowedDate: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(), // 25 days ago
        dueDate: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString(), // 11 days overdue
        daysOverdue: 11,
        fineAmount: 55, // ₹55 (11 days × ₹5)
        status: FineStatus.UNPAID
    },
    {
        fineId: 'F003',
        bookId: 'B006',
        bookTitle: 'The Hobbit',
        bookAuthor: 'J.R.R. Tolkien',
        borrowedDate: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000).toISOString(), // 18 days ago
        dueDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(), // 4 days overdue
        daysOverdue: 4,
        fineAmount: 20, // ₹20 (4 days × ₹5)
        status: FineStatus.UNPAID
    }
];

/**
 * Mock payment history
 */
let PAYMENT_HISTORY: PaymentRecord[] = [
    {
        paymentId: 'PAY001',
        userId: 'test@library.com',
        userName: 'Test User',
        userEmail: 'test@library.com',
        fineIds: ['F000'],
        totalAmount: 25,
        paymentMethod: PaymentMethod.UPI,
        paymentDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 days ago
        transactionId: 'TXN-' + Date.now() + '-001',
        receiptNumber: 'RCP-' + Date.now() + '-001'
    }
];

/**
 * Fine API Service for managing overdue fines and payments
 * This simulates async behavior and can be easily replaced with real HTTP calls
 */
export class FineApiService {
    /**
     * Get all overdue books with calculated fines for the current user
     * @returns Observable of overdue books array
     */
    static getOverdueBooks(): Observable<OverdueBook[]> {
        // In real app, this would fetch from backend
        // For now, we'll use the mock fine data
        const overdueBooks: OverdueBook[] = MOCK_FINES
            .filter(fine => fine.status === FineStatus.UNPAID)
            .map(fine => ({
                bookId: fine.bookId,
                borrowedDate: fine.borrowedDate,
                book: {
                    id: 0,
                    publicId: fine.bookId,
                    bookTitle: fine.bookTitle,
                    bookId: fine.bookId,
                    title: fine.bookTitle,
                    author: fine.bookAuthor,
                    category: 'Fiction', // Mock category
                    description: 'Book description', // Mock description
                    totalCopies: 0, // 0 because it's borrowed/overdue
                    availabilityStatus: AvailabilityStatus.BORROWED,
                    totalAvailableCopies: 0
                },
                dueDate: fine.dueDate,
                daysOverdue: fine.daysOverdue,
                fineAmount: fine.fineAmount
            }));

        return of(overdueBooks).pipe(delay(300));
    }

    /**
     * Get all unpaid fines for the current user
     * @returns Observable of fines array
     */
    static getUnpaidFines(): Observable<Fine[]> {
        const unpaidFines = MOCK_FINES.filter(fine => fine.status === FineStatus.UNPAID);
        return of(unpaidFines).pipe(delay(200));
    }

    /**
     * Get total unpaid fines amount
     * @returns Observable of total amount
     */
    static getTotalUnpaidFines(): Observable<number> {
        const total = MOCK_FINES
            .filter(fine => fine.status === FineStatus.UNPAID)
            .reduce((sum, fine) => sum + fine.fineAmount, 0);
        return of(total).pipe(delay(200));
    }

    /**
     * Check if user has unpaid fines
     * @returns Observable of boolean
     */
    static hasUnpaidFines(): Observable<boolean> {
        const hasUnpaid = MOCK_FINES.some(fine => fine.status === FineStatus.UNPAID);
        return of(hasUnpaid).pipe(delay(100));
    }

    /**
     * Process payment for all unpaid fines
     * @param paymentMethod - Selected payment method (CARD or UPI)
     * @param userEmail - User's email for receipt
     * @param userName - User's name for receipt
     * @returns Observable of payment result
     */
    static processPayment(
        paymentMethod: PaymentMethod,
        userEmail: string,
        userName: string
    ): Observable<PaymentResult> {
        const unpaidFines = MOCK_FINES.filter(fine => fine.status === FineStatus.UNPAID);

        if (unpaidFines.length === 0) {
            return of({
                success: false,
                message: 'No unpaid fines to process.'
            }).pipe(delay(300));
        }

        const totalAmount = unpaidFines.reduce((sum, fine) => sum + fine.fineAmount, 0);
        const paymentId = 'PAY' + Date.now();
        const transactionId = 'TXN-' + Date.now();
        const receiptNumber = 'RCP-' + Date.now();
        const paymentDate = new Date().toISOString();

        // Create payment record
        const paymentRecord: PaymentRecord = {
            paymentId,
            userId: userEmail,
            userName,
            userEmail,
            fineIds: unpaidFines.map(f => f.fineId),
            totalAmount,
            paymentMethod,
            paymentDate,
            transactionId,
            receiptNumber
        };

        // Add to payment history
        PAYMENT_HISTORY.push(paymentRecord);

        // Update fine statuses to PAID
        unpaidFines.forEach(fine => {
            const index = MOCK_FINES.findIndex(f => f.fineId === fine.fineId);
            if (index !== -1) {
                MOCK_FINES[index] = {
                    ...MOCK_FINES[index],
                    status: FineStatus.PAID,
                    paidDate: paymentDate,
                    paymentId
                };
            }
        });

        return of({
            success: true,
            message: `Payment of ₹${totalAmount} processed successfully via ${paymentMethod}.`,
            paymentId,
            receiptNumber
        }).pipe(delay(1000)); // Simulate payment processing delay
    }

    /**
     * Get payment history for the current user
     * @returns Observable of payment records array
     */
    static getPaymentHistory(): Observable<PaymentRecord[]> {
        return of([...PAYMENT_HISTORY]).pipe(delay(200));
    }

    /**
     * Generate receipt for a payment
     * @param paymentId - Payment ID to generate receipt for
     * @param userMobile - User's mobile number for receipt
     * @returns Observable of payment receipt
     */
    static generateReceipt(paymentId: string, userMobile: string): Observable<PaymentReceipt | null> {
        const payment = PAYMENT_HISTORY.find(p => p.paymentId === paymentId);

        if (!payment) {
            return of(null).pipe(delay(200));
        }

        // Get fine details for the receipt
        const fineDetails = payment.fineIds
            .map(fineId => MOCK_FINES.find(f => f.fineId === fineId))
            .filter((fine): fine is Fine => fine !== undefined);

        const receipt: PaymentReceipt = {
            receiptNumber: payment.receiptNumber,
            transactionId: payment.transactionId,
            paymentDate: payment.paymentDate,
            userName: payment.userName,
            userEmail: payment.userEmail,
            userMobile,
            items: fineDetails.map(fine => ({
                bookTitle: fine.bookTitle,
                bookAuthor: fine.bookAuthor,
                bookId: fine.bookId,
                daysOverdue: fine.daysOverdue,
                fineAmount: fine.fineAmount
            })),
            totalAmount: payment.totalAmount,
            paymentMethod: payment.paymentMethod
        };

        return of(receipt).pipe(delay(200));
    }

    /**
     * Calculate fine amount based on days overdue
     * @param daysOverdue - Number of days overdue
     * @returns Fine amount
     */
    static calculateFine(daysOverdue: number): number {
        return Math.max(0, daysOverdue) * FINE_PER_DAY;
    }

    /**
     * Calculate due date based on borrowed date
     * @param borrowedDate - ISO date string
     * @returns Due date as ISO string
     */
    static calculateDueDate(borrowedDate: string): string {
        const date = new Date(borrowedDate);
        date.setDate(date.getDate() + BORROWING_PERIOD_DAYS);
        return date.toISOString();
    }

    /**
     * Calculate days overdue
     * @param dueDate - ISO date string
     * @returns Number of days overdue (0 if not overdue)
     */
    static calculateDaysOverdue(dueDate: string): number {
        const due = new Date(dueDate);
        const now = new Date();
        const diffTime = now.getTime() - due.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return Math.max(0, diffDays);
    }
}
