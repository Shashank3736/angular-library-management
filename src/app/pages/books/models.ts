/**
 * Book availability status enum
 */
export enum AvailabilityStatus {
    AVAILABLE = 'AVAILABLE',
    UNAVAILABLE = 'UNAVAILABLE',
    BORROWED = 'BORROWED'
}

/**
 * Author from API response
 * Note: Backend may include circular 'book' reference which we ignore
 */
export interface ApiAuthor {
    id?: number;
    name: string;
    email?: string;
    publicId?: string;
    book?: unknown; // Circular reference from backend - ignored during mapping
}

/**
 * Book from API response
 */
export interface ApiBook {
    id: number;
    publicId: string;
    bookTitle: string;
    category: string;
    coverUrl?: string;
    totalCopies: number;
    totalAvailableCopies?: number; // Available from admin/books endpoint
    description?: string;
    authors?: ApiAuthor[]; // Made optional as backend might send flattened author
    author?: string; // Flattened author name from backend
}

/**
 * Standard API response wrapper
 */
export interface ApiResponse<T> {
    status: 'SUCCESS' | 'ERROR';
    message: string;
    data: T;
    timestamp: string;
}

/**
 * Book interface for frontend display (mapped from API)
 */
export interface Book {
    id: number;          // DB ID
    publicId: string;    // UUID
    bookTitle: string;   // Backend name

    // Aliases and Derived properties
    bookId: string;      // Alias for publicId (UI uses this)
    title: string;       // Alias for bookTitle (UI uses this)
    author: string;      // UI uses this (joined from authors)
    authors?: ApiAuthor[]; // Backend returns Set<Author>
    category: string;
    description: string;
    coverUrl?: string;
    coverImage?: string; // Alias for coverUrl
    totalCopies: number;
    availabilityStatus: AvailabilityStatus;
    borrowedUntil?: string;
    totalAvailableCopies: number;
    authorEmail?: string;
    authorName?: string;

}

/**
 * Search filters interface for book search
 */
export interface BookSearchFilters {
    query?: string; // Single search query for API
    // Legacy fields for admin compatibility (used for client-side filtering)
    title?: string;
    author?: string;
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
 * API response for a single borrow record
 */
export interface ApiBorrowRecord {
    id: number;
    user: {
        id: number;
        version: number;
        publicId: string;
        customerName: string;
        email: string;
        countryCode: string | null;
        mobileNumber: string | null;
        address: string | null;
        dateOfBirth: string | null;
        secretQuestion: string | null;
        totalUnpaidFine: number;
        roles: string[];
        enabled: boolean;
        accountNonLocked: boolean;
        accountNonExpired: boolean;
        credentialsNonExpired: boolean;
        defaulter: boolean;
        username: string;
    };
    bookCopy: {
        id: number;
        version: number;
        copyPublicId: string;
        status: string;
        bookTitle: string;
    };
    issueDate: string;
    dueDate: string;
    returnDate: string | null;
    status: string;
    fineAmount: number;
    borrowedDate: string;
    book: ApiBook;
}

/**
 * Interface for tracking books borrowed by the current user
 */
export interface BorrowedBook {
    bookId: string;
    borrowedDate: string; // ISO date string
    dueDate?: string; // ISO date string for when book is due

    returnDate?: string | null; // ISO date string from API
    status?: string; // Status of the borrowed book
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
    first?: boolean;
    last?: boolean;
    empty?: boolean;
}

/**
 * Book update request for admin operations
 */
export interface BookUpdateRequest {
    title: string;
    author: string;
    category: string;
    description: string;
}

/**
 * Information about a member borrowing a book
 */
export interface BookBorrower {
    user: {
        customerName: string;
        publicId: string;
    };
    issueDate: string;
    dueDate: string;
    returnedDate?: string;
    status?: string;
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
    complainantName?: string;
    assignedStaffId?: string; // UUID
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
    id?: number; // Borrow record ID
    user: {
        publicId: string;
        customerName: string;
        email: string;
    };
    book: Book;
    status?: string; // From template usage
    fineAmount?: number; // From template usage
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

/**
 * Result of a borrow operation
 */
export interface BorrowResult {
    success: boolean;
    message: string;
    book?: Book;
    data?: any;
}

/**
 * Maps an API book to frontend Book format
 * Handles potential circular references from backend gracefully
 */
export function mapApiBookToBook(apiBook: ApiBook): Book {
    try {
        // Safely extract author names, avoiding circular references
        let authorName = 'Unknown Author';

        if (apiBook.author) {
            authorName = apiBook.author;
        } else if (apiBook.authors && Array.isArray(apiBook.authors) && apiBook.authors.length > 0) {
            const authorNames = apiBook.authors
                .filter(a => a && typeof a.name === 'string')
                .map(a => a.name);
            if (authorNames.length > 0) {
                authorName = authorNames.join(', ');
            }
        }

        return {
            id: apiBook.id,
            publicId: apiBook.publicId || '',
            bookId: apiBook.publicId || '',
            bookTitle: apiBook.bookTitle || 'Untitled',
            title: apiBook.bookTitle || 'Untitled',
            author: authorName,
            authors: apiBook.authors,
            category: apiBook.category || 'UNCATEGORIZED',
            description: apiBook.description || '',
            totalCopies: apiBook.totalCopies || 0,
            coverUrl: apiBook.coverUrl,
            coverImage: apiBook.coverUrl,
            availabilityStatus: (apiBook.totalAvailableCopies ?? apiBook.totalCopies ?? 0) > 0
                ? AvailabilityStatus.AVAILABLE
                : AvailabilityStatus.UNAVAILABLE,
            totalAvailableCopies: apiBook.totalAvailableCopies ?? apiBook.totalCopies ?? 0,
            authorName: authorName,
            authorEmail: apiBook.authors && apiBook.authors.length > 0 ? apiBook.authors[0].email : undefined
        };
    } catch (error) {
        console.error('Error mapping API book to frontend model:', error, apiBook);
        // Return a safe default
        return {
            id: apiBook?.id || 0,
            publicId: apiBook?.publicId || 'unknown',
            bookId: apiBook?.publicId || 'unknown',
            bookTitle: apiBook?.bookTitle || 'Error loading book',
            title: apiBook?.bookTitle || 'Error loading book',
            author: 'Unknown Author',
            category: 'UNCATEGORIZED',
            description: '',
            totalCopies: 0,
            availabilityStatus: AvailabilityStatus.UNAVAILABLE,
            totalAvailableCopies: 0
        };
    }
}
