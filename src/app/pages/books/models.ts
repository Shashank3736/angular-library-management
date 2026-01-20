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
    bookId: string;
    title: string;
    author: string;
    category: string;
    description: string; // Book description
    availabilityStatus: AvailabilityStatus;
    borrowedUntil?: string; // ISO date string, only present when status is BORROWED
    coverImage?: string; // Optional book cover URL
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
