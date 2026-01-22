export type DonationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Donation {
    id: number;
    bookTitle: string;
    author: string;
    quantityOffered: number;
    status: DonationStatus;
    submittedAt: string; // ISO Date string
}

export interface CreateDonationRequest {
    bookTitle: string;
    author: string;
    quantityOffered: number;
}

