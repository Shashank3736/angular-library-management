import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map, forkJoin, of, catchError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiFine, ApiResponse, PaymentMethod, PaymentResult } from './models';
import { AuthService } from '../../auth/auth.service';

/**
 * Fine Service for managing fines via backend API
 */
@Injectable({
    providedIn: 'root'
})
export class FineService {
    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);
    private readonly baseUrl = `${environment.apiBaseUrl}/fines`;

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
     * Get all fines for the current user
     * @returns Observable of fines array
     */
    getMyFines(): Observable<ApiFine[]> {
        return this.http.get<ApiResponse<ApiFine[]>>(
            this.baseUrl,
            { headers: this.getHeaders() }
        ).pipe(
            map(response => response.data || [])
        );
    }

    /**
     * Get only unpaid fines for the current user
     * @returns Observable of unpaid fines array
     */
    getUnpaidFines(): Observable<ApiFine[]> {
        return this.http.get<ApiResponse<ApiFine[]>>(
            `${this.baseUrl}`,
            { headers: this.getHeaders() }
        ).pipe(
            map(response => (response.data || []).filter(fine => !fine.paid))
        );
    }

    /**
     * Pay a specific fine
     * @param fineId - ID of the fine to pay
     * @returns Observable of the paid fine
     */
    payFine(fineId: number): Observable<ApiFine> {
        return this.http.post<ApiResponse<ApiFine>>(
            `${this.baseUrl}/${fineId}/pay`,
            {},
            { headers: this.getHeaders() }
        ).pipe(
            map(response => response.data)
        );
    }

    /**
     * Pay all unpaid fines
     * Calls the pay endpoint for each unpaid fine sequentially
     * @returns Observable of payment result
     */
    payAllFines(fines: ApiFine[]): Observable<PaymentResult> {
        if (fines.length === 0) {
            return of({
                success: false,
                message: 'No unpaid fines to process.'
            });
        }

        const totalAmount = fines.reduce((sum, fine) => sum + fine.amount, 0);

        // Create payment requests for all fines
        const paymentRequests = fines.map(fine =>
            this.payFine(fine.id).pipe(
                catchError(error => {
                    console.error(`Error paying fine ${fine.id}:`, error);
                    throw error;
                })
            )
        );

        // Execute all payments
        return forkJoin(paymentRequests).pipe(
            map(() => ({
                success: true,
                message: `Payment of ₹${totalAmount} processed successfully.`,
                paymentId: `PAY${Date.now()}`
            })),
            catchError(error => {
                console.error('Payment processing error:', error);
                return of({
                    success: false,
                    message: 'Payment processing failed. Please try again.'
                });
            })
        );
    }

    /**
     * Check if user has unpaid fines
     * @returns Observable of boolean
     */
    hasUnpaidFines(): Observable<boolean> {
        return this.getUnpaidFines().pipe(
            map(fines => fines.length > 0)
        );
    }

    /**
     * Get total unpaid fines amount
     * @returns Observable of total amount
     */
    getTotalUnpaidAmount(): Observable<number> {
        return this.getUnpaidFines().pipe(
            map(fines => fines.reduce((sum, fine) => sum + fine.amount, 0))
        );
    }
}
