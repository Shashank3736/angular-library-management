import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { CreateDonationRequest, Donation, DonationResponse } from './models';

// Mock data


@Injectable({
    providedIn: 'root'
})
export class DonationsApiService {
    private http = inject(HttpClient);
    private readonly API_URL = 'http://localhost:8080/api/v1';

    getDonations(): Observable<Donation[]> {
        return this.http.get<DonationResponse>(`${this.API_URL}/donations/my`).pipe(
            map(response => response.data)
        );
    }

    createDonation(request: CreateDonationRequest): Observable<Donation> {
        return this.http.post<{ data: Donation }>(`${this.API_URL}/donations`, request).pipe(
            map(response => response.data)
        );
    }
}
