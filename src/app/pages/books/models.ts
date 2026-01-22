/**
 * Book availability status enum
 */
export enum AvailabilityStatus {
    AVAILABLE = 'AVAILABLE',
    UNAVAILABLE = 'UNAVAILABLE',
    BORROWED = 'BORROWED'
}

/**
 * Book interface representing a library book
 */
export interface Book {
    id: number;          // DB ID
    publicId: string;    // UUID
    bookId: string;      // Alias for publicId (UI uses this)
    bookTitle: string;   // Backend name
    title: string;       // Alias for bookTitle (UI uses this)
    author: string;      // UI uses this
    authors?: any[];     // Backend returns Set<Author>
    category: string;
    description: string;
    coverUrl?: string;
    totalCopies: number;
    availabilityStatus?: AvailabilityStatus;
    borrowedUntil?: string;
}

/**
 * Search filters interface for book search
 */
export interface BookSearchFilters {
    author?: string;
    title?: string;
    category?: string;
    bookId?: string;
}

/**
 * Category interface for dropdown options
 */
export interface BookCategory {
    value: string;
    label: string;
}

/**
 * Interface for tracking books borrowed by the current user
 */
export interface BorrowedBook {
    bookId: string;
    borrowedDate: string; // ISO date string
    returnedDate?: string; // ISO date string, optional
}

/**
 * Result of a borrow operation
 */
export interface BorrowResult {
    success: boolean;
    message: string;
    book?: Book;
}

/**
 * Pagination request parameters
 */
export interface PageRequest {
    page: number;
    size: number;
    sort?: string;
    direction?: string;
}

/**
 * Generic pagination result
 */
export interface PageResult<T> {
    content: T[];
    totalElements: number;
    totalPages: number;
    size: number;
    number: number;
}

/**
 * Book update request for admin operations
 */
export interface BookUpdateRequest {
    title: string;
    author: string;
    category: string;
    description: string;
    // bookId is intentionally omitted as it should not be editable
}

/**
 * Information about a member borrowing a book
 */
export interface BookBorrower {
    memberId: string;
    memberName: string;
    borrowedDate: string;
    expectedReturnDate: string;
}

/**
 * Result of a book update operation
 */
export interface UpdateResult {
    success: boolean;
    message: string;
    book?: Book;
}
export interface BookDonation {
    id: number;
    user: {
        publicId: string;
        customerName: string;
        email: string;
    };
    bookTitle: string;
    author: string;
    quantityOffered: number;
    quantityApproved: number;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    adminNotes?: string;
    createdAt: string;
    processedAt?: string;
}

/**
 * Donation Approval Request DTO
 */
export interface DonationApprovalRequest {
    quantityApproved: number;
    adminNotes: string;
}

/**
 * Complaint Status Enum
 */
export enum ComplaintStatus {
    PENDING = 'PENDING',
    ASSIGNED = 'ASSIGNED',
    IN_PROGRESS = 'IN_PROGRESS',
    RESOLVED = 'RESOLVED',
    REJECTED_FIRST = 'REJECTED_FIRST',
    ESCALATED_TO_ADMIN = 'ESCALATED_TO_ADMIN',
    REJECTED = 'REJECTED',
    CLOSED = 'CLOSED'
}

/**
 * Complaint Category Enum
 */
export enum ComplaintCategory {
    BOOK_DAMAGE = 'BOOK_DAMAGE',
    FINE_DISPUTE = 'FINE_DISPUTE',
    STAFF_BEHAVIOR = 'STAFF_BEHAVIOR',
    BORROW_ISSUE = 'BORROW_ISSUE',
    SYSTEM_ERROR = 'SYSTEM_ERROR',
    FACILITY = 'FACILITY',
    DONATION_ISSUE = 'DONATION_ISSUE',
    OTHER = 'OTHER'
}

/**
 * Complaint interface matching Backend DTO
 */
export interface Complaint {
    complaintId: string;
    subject: string;
    description: string;
    category: ComplaintCategory;
    status: ComplaintStatus;
    complainantName?: string; // Customer name who submitted the complaint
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
}

/**
 * Complaint Action Request (Resolve/Reject)
 */
export interface ComplaintActionRequest {
    response: string;
    notes?: string;
}

/**
 * Dashboard Statistics interface matching Backend DTO
 */
export interface DashboardStats {
    totalBooks: number;
    totalBookCopies: number;
    availableCopies: number;
    borrowedCopies: number;
    totalUsers: number;
    totalStaff: number;
    totalAdmins: number;
    defaulterUsers: number;
    activeLoans: number;
    overdueBooks: number;
    totalLoansToday: number;
    totalReturnsToday: number;
    totalFinesCollected: number;
    totalUnpaidFines: number;
    unpaidFineCount: number;
    pendingDonations: number;
    approvedDonationsTotal: number;
    pendingComplaints: number;
    escalatedComplaints: number;
    resolvedComplaintsToday: number;
    totalAuthors: number;
}

/**
 * Extended Borrowed Book with full book details for admin view
 */
export interface AdminBorrowedBook extends BorrowedBook {
    user: {
        publicId: string;
        customerName: string;
        email: string;
    };
    book: Book;
}

export interface User {
    id: number;
    publicId: string;
    customerName: string;
    email: string;
    mobileNumber?: string;
    countryCode?: string;
    address?: string;
    dateOfBirth?: string;
    defaulter: boolean;
    totalUnpaidFine: number;
    roles: string[];
}

/**
 * User registration/creation request
 */
export interface UserCreateRequest {
    customerName: string;
    email: string;
    password?: string;
    countryCode?: string;
    mobileNumber?: string;
    address?: string;
    dateOfBirth?: string;
    secretQuestion?: string;
    secretAnswer?: string;
}

export interface BorrowResult {
    success: boolean;
    message: string;
    data?: any;
}