import { Injectable } from '@angular/core';
import { Observable, of, delay } from 'rxjs';
import { Donation, DonationStatus } from './models';

@Injectable({
  providedIn: 'root'
})
export class DonationService {
  private donations: Donation[] = [
    {
      id: '1',
      bookTitle: 'The Great Gatsby',
      author: 'F. Scott Fitzgerald',
      condition: 'Good',
      quantity: 1,
      status: 'Pending',
      submissionDate: new Date('2023-10-26').toISOString()
    },
    {
      id: '2',
      bookTitle: 'Clean Code',
      author: 'Robert C. Martin',
      condition: 'New',
      quantity: 2,
      status: 'Accepted',
      submissionDate: new Date('2023-10-20').toISOString()
    }
  ];

  getDonations(): Observable<Donation[]> {
    return of(this.donations).pipe(delay(500));
  }

  submitDonation(donation: Omit<Donation, 'id' | 'status' | 'submissionDate'>): Observable<Donation> {
    const newDonation: Donation = {
      ...donation,
      id: Math.random().toString(36).substring(2, 9),
      status: 'Pending',
      submissionDate: new Date().toISOString()
    };

    // Simulate backend processing
    this.donations = [newDonation, ...this.donations];

    return of(newDonation).pipe(delay(800));
  }
}
