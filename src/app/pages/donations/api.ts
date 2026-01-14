import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { tap, delay } from 'rxjs/operators';
import { Donation, CreateDonationRequest } from './models';

// Mock data
const MOCK_DONATIONS: Donation[] = [
    {
        id: 'D001',
        bookTitle: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        condition: 'Good',
        quantity: 1,
        status: 'Pending',
        submissionDate: new Date(Date.now() - 86400000).toISOString() // Yesterday
    },
    {
        id: 'D002',
        bookTitle: 'Clean Code',
        author: 'Robert C. Martin',
        condition: 'New',
        quantity: 2,
        status: 'Accepted',
        submissionDate: new Date(Date.now() - 172800000).toISOString() // 2 days ago
    }
];

@Injectable({
    providedIn: 'root'
})
export class DonationsApiService {

    getDonations(): Observable<Donation[]> {
        return of([...MOCK_DONATIONS]).pipe(
            delay(500), // Simulate network delay
            tap(() => console.log('API: getDonations emitted'))
        );
    }

    createDonation(request: CreateDonationRequest): Observable<Donation> {
        const newDonation: Donation = {
            id: `D${Date.now()}`,
            ...request,
            status: 'Pending',
            submissionDate: new Date().toISOString()
        };
        MOCK_DONATIONS.unshift(newDonation);
        return of(newDonation).pipe(
            delay(500), // Simulate network delay
            tap(() => console.log('API: createDonation emitted'))
        );
    }
}
