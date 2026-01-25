export type DonationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Donation {
    id: number;
    bookTitle: string;
    author: string;
    quantityOffered: number;
    quantityApproved: number;
    status: DonationStatus;
    adminNotes: string | null;
    createdAt: string;
    processedAt: string | null;
}

export interface CreateDonationRequest {
    bookTitle: string;
    author: string;
    quantityOffered: number;
}

export interface DonationResponse {
    status: string;
    message: string;
    data: Donation[];
    timestamp: string;
}

