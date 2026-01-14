export type DonationStatus = 'Pending' | 'Accepted' | 'Rejected';

export type BookCondition = 'New' | 'Good' | 'Fair' | 'Poor';

export interface Donation {
    id: string;
    bookTitle: string;
    author: string;
    condition: BookCondition;
    quantity: number;
    photoUrl?: string;
    status: DonationStatus;
    submissionDate: string; // ISO Date string
}

export interface CreateDonationRequest {
    bookTitle: string;
    author: string;
    condition: BookCondition;
    quantity: number;
    photoUrl?: string;
}

export const BOOK_CONDITIONS: BookCondition[] = [
    'New', 'Good', 'Fair', 'Poor'
];
