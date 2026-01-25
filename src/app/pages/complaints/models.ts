export type ComplaintStatus = 'OPEN' | 'ASSIGNED' | 'RESOLVED' | 'CLOSED';

export enum ComplaintCategory {
    /** Issues related to book condition or quality */
    BOOK_DAMAGE = 'BOOK_DAMAGE',

    /** Complaints about wrong fines or penalties */
    FINE_DISPUTE = 'FINE_DISPUTE',

    /** Issues with library staff behavior */
    STAFF_BEHAVIOR = 'STAFF_BEHAVIOR',

    /** Problems with borrowing or returning books */
    BORROW_ISSUE = 'BORROW_ISSUE',

    /** Technical problems with library system */
    SYSTEM_ERROR = 'SYSTEM_ERROR',

    /** Issues related to library facilities */
    FACILITY = 'FACILITY',

    /** Issues related to donation process */
    DONATION_ISSUE = 'DONATION_ISSUE',

    /** Any other category not listed */
    OTHER = 'OTHER'
}

export type ContactPreference = 'PHONE' | 'EMAIL';

export interface Complaint {
    complaintId: string;
    subject: string;
    description: string;
    category: ComplaintCategory;
    status: ComplaintStatus;
    complainantName: string;
    assignedStaffName?: string;
    secondStaffName?: string;
    adminName?: string;
    staffResponse?: string;
    secondStaffResponse?: string;
    adminResponse?: string;
    resolutionNotes?: string;
    rejectionReason?: string;
    createdAt: string;
    assignedAt?: string;
    resolvedAt?: string;
    updatedAt: string;
    // Optional fields that might not be in the new response but kept for compatibility if needed, 
    // or marked optional as they are missing in the provided JSON
    membershipId?: string;
    contactPreference?: ContactPreference;
}

export interface CreateComplaintRequest {
    subject: string; // API uses 'subject' instead of 'title'
    description: string;
    category: ComplaintCategory;
}

export interface UpdateComplaintRequest {
    subject?: string; // API uses 'subject' instead of 'title'
    description?: string;
    category?: ComplaintCategory;
}

export interface ComplaintTrackingInfo {
    id: string;
    status: ComplaintStatus;
    currentStage: string;
    estimatedResolutionDate?: string;
    notes?: string;
}

export interface ComplaintActionRequest {
    action: 'RESOLVE' | 'REJECT' | 'IN_PROGRESS';
    response: string;
    notes?: string;
}

export interface ResolveComplaintRequest {
    response: string;
    notes?: string;
}

export interface RejectComplaintRequest {
    response: string;
    notes?: string;
}

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
    ComplaintCategory.BOOK_DAMAGE,
    ComplaintCategory.FINE_DISPUTE,
    ComplaintCategory.STAFF_BEHAVIOR,
    ComplaintCategory.BORROW_ISSUE,
    ComplaintCategory.SYSTEM_ERROR,
    ComplaintCategory.FACILITY,
    ComplaintCategory.DONATION_ISSUE,
    ComplaintCategory.OTHER
];

export const CONTACT_PREFERENCES: ContactPreference[] = [
    'PHONE', 'EMAIL'
];

// Display mapping for categories (for UI display)
export const CATEGORY_DISPLAY_NAMES: Record<ComplaintCategory, string> = {
    [ComplaintCategory.BOOK_DAMAGE]: 'Book Condition',
    [ComplaintCategory.FINE_DISPUTE]: 'Fines',
    [ComplaintCategory.STAFF_BEHAVIOR]: 'Staff Behavior',
    [ComplaintCategory.BORROW_ISSUE]: 'Borrow Issue',
    [ComplaintCategory.SYSTEM_ERROR]: 'System Error',
    [ComplaintCategory.FACILITY]: 'Facility',
    [ComplaintCategory.DONATION_ISSUE]: 'Donation Issue',
    [ComplaintCategory.OTHER]: 'Other'
};

// Display mapping for statuses (for UI display)
export const STATUS_DISPLAY_NAMES: Record<ComplaintStatus, string> = {
    'OPEN': 'Open',
    'ASSIGNED': 'Assigned',
    'RESOLVED': 'Resolved',
    'CLOSED': 'Closed'
};
