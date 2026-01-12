export type ComplaintStatus = 'Open' | 'Resolved' | 'Closed';

export type ComplaintCategory = 'Service' | 'Book Condition' | 'Fines' | 'Facility' | 'Other';

export type ContactPreference = 'Phone' | 'Email';

export interface Complaint {
    id: string;
    category: ComplaintCategory;
    membershipId: string;
    title: string;
    description: string;
    contactPreference: ContactPreference;
    status: ComplaintStatus;
    createdAt: string; // ISO Date string
}

export interface CreateComplaintRequest {
    category: ComplaintCategory;
    membershipId: string;
    title: string;
    description: string;
    contactPreference: ContactPreference;
}

export interface UpdateComplaintRequest {
    category?: ComplaintCategory;
    membershipId?: string;
    title?: string;
    description?: string;
    contactPreference?: ContactPreference;
}

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
    'Service', 'Book Condition', 'Fines', 'Facility', 'Other'
];

export const CONTACT_PREFERENCES: ContactPreference[] = [
    'Phone', 'Email'
];
