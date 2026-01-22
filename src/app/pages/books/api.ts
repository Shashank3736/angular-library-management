import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import {
    Book,
    BookSearchFilters,
    AvailabilityStatus,
    BookCategory,
    BorrowResult,
    BorrowedBook,
    ApiBorrowRecord,
    PageRequest,
    PageResult,
    ApiBook,
    ApiResponse,
    mapApiBookToBook,
    BookBorrower,
    BookUpdateRequest,
    UpdateResult
} from './models';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../auth/auth.service';

/**
 * Available book categories
 */
export const BOOK_CATEGORIES: BookCategory[] = [
    { value: 'TECHNOLOGY', label: 'Technology' },
    { value: 'FICTION', label: 'Fiction' },
    { value: 'NON_FICTION', label: 'Non-Fiction' },
    { value: 'SCIENCE', label: 'Science' },
    { value: 'HISTORY', label: 'History' },
    { value: 'BIOGRAPHY', label: 'Biography' },
];

/**
 * HTTP-based API service for book operations
 * Uses Angular HttpClient to communicate with backend
 */
@Injectable({
    providedIn: 'root'
})
export class BookApiService {
    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);
    private readonly baseUrl = `${environment.apiBaseUrl}/api/v1/books`;
    private readonly borrowUrl = `${environment.apiBaseUrl}/api/v1/borrow`;

    // Track books borrowed by current user (client-side until API provides this)
    private userBorrowedBookIds: Set<string> = new Set();

    /**
     * Paginated API response structure
     */
    private parsePagedResponse(response: ApiResponse<{ content: ApiBook[]; page: number; totalPages: number; totalElements: number; size: number }>): Book[] {
        if (response.status === 'SUCCESS' && response.data?.content) {
            return response.data.content.map(mapApiBookToBook);
        }
        return [];
    }

    /**
     * Get all books from the API
     * @returns Observable of all books
     */
    getAllBooks(): Observable<Book[]> {
        // Fetch with large page size to get all books
        return this.http.get<ApiResponse<{ content: ApiBook[]; page: number; totalPages: number; totalElements: number; size: number }>>(this.baseUrl).pipe(
            map(response => this.parsePagedResponse(response)),
            catchError(error => {
                console.error('Error fetching books:', error);
                return of([]);
            })
        );
    }

    /**
     * Filter books client-side by search query (searches both title and author)
     * @param books - Array of books to filter
     * @param query - Search keyword
     * @returns Filtered array of books matching the query
     */
    private filterBooksByQuery(books: Book[], query: string): Book[] {
        if (!query.trim()) {
            return books;
        }
        const lowerQuery = query.toLowerCase().trim();
        return books.filter(book =>
            book.title.toLowerCase().includes(lowerQuery) ||
            book.author.toLowerCase().includes(lowerQuery) ||
            book.category.toLowerCase().includes(lowerQuery) ||
            book.bookId.toLowerCase().includes(lowerQuery)
        );
    }

    /**
     * Search books based on provided filters with client-side filtering and pagination
     * Fetches all books from API and filters them on the frontend
     * @param filters - Search criteria (currently just query)
     * @param pageRequest - Pagination parameters (handled client-side)
     * @returns Observable of paginated result of filtered books
     */
    searchBooks(filters: BookSearchFilters, pageRequest?: PageRequest): Observable<PageResult<Book>> {
        return this.getAllBooks().pipe(
            map(books => {
                // Apply client-side filtering if query is provided
                const filteredBooks = filters.query?.trim()
                    ? this.filterBooksByQuery(books, filters.query.trim())
                    : books;
                return this.paginateClientSide(filteredBooks, pageRequest);
            })
        );
    }

    /**
     * Get a single book by public ID
     * @param bookId - The book's public ID
     * @returns Observable of the book or undefined
     */
    getBookById(bookId: string): Observable<Book | undefined> {
        // Fetch all books and find the one with matching ID
        return this.getAllBooks().pipe(
            map(books => books.find(book => book.bookId === bookId)),
            catchError(error => {
                console.error('Error fetching book:', error);
                return of(undefined);
            })
        );
    }

    /**
     * Client-side pagination of results
     * @param items - Array of items to paginate
     * @param pageRequest - Pagination parameters
     * @returns PageResult containing the slice of items and metadata
     */
    paginateClientSide<T>(items: T[], pageRequest?: PageRequest): PageResult<T> {
        const page = pageRequest?.page || 0;
        const size = pageRequest?.size || 1000;
        const totalElements = items.length;
        const totalPages = Math.ceil(totalElements / size);

        const startIndex = page * size;
        const endIndex = Math.min(startIndex + size, totalElements);
        const content = items.slice(startIndex, endIndex);

        return {
            content,
            totalElements,
            totalPages,
            size,
            number: page
        };
    }

    /**
     * Get the set of book IDs borrowed by the current user
     * @returns Observable of borrowed book IDs
     */
    getUserBorrowedBookIds(): Observable<Set<string>> {
        // Return the client-side tracked set for now
        // TODO: Fetch from API when endpoint is available
        return of(this.userBorrowedBookIds);
    }

    /**
     * Check if the current user has already borrowed a specific book
     * @param bookId - The book ID to check
     * @returns Observable of boolean
     */
    isBookBorrowedByUser(bookId: string): Observable<boolean> {
        return of(this.userBorrowedBookIds.has(bookId));
    }

    /**
     * Borrow a book for the current user
     * @param bookPublicId - The book's public ID to borrow
     * @returns Observable of borrow result
     */
    borrowBook(bookPublicId: string): Observable<BorrowResult> {
        // Get user's public ID from AuthService (extracted from JWT token)
        const userPublicId = this.authService.getUserPublicId();

        if (!userPublicId) {
            return of({
                success: false,
                message: 'Unable to borrow: User ID not found. Please log in again.'
            });
        }

        // Check if already borrowed by user
        if (this.userBorrowedBookIds.has(bookPublicId)) {
            return of({
                success: false,
                message: 'You have already borrowed this book.'
            });
        }

        const issueRequest = {
            bookPublicId,
            userPublicId
        };

        return this.http.post<ApiResponse<any>>(`${this.borrowUrl}/issue`, issueRequest).pipe(
            map(response => {
                if (response.status === 'SUCCESS') {
                    // Track locally
                    this.userBorrowedBookIds.add(bookPublicId);
                    return {
                        success: true,
                        message: response.message || 'Book borrowed successfully!'
                    };
                }
                return {
                    success: false,
                    message: response.message || 'Failed to borrow book.'
                };
            }),
            catchError(error => {
                console.error('Error borrowing book:', error);
                const errorMessage = error.error?.message || 'An error occurred while borrowing the book.';
                return of({
                    success: false,
                    message: errorMessage
                });
            })
        );
    }

    /**
     * Get the list of books currently borrowed by the current user
     * @returns Observable of borrowed books
     */
    getUserBorrowedBooks(): Observable<BorrowedBook[]> {
        return this.http.get<ApiResponse<ApiBorrowRecord[]>>(`${this.borrowUrl}/my`).pipe(
            map(response => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data.map(record => this.mapApiBorrowRecordToBorrowedBook(record));
                }
                return [];
            }),
            catchError(error => {
                console.error('Error fetching borrowed books:', error);
                return of([]);
            })
        );
    }

    /**
     * Get the history of books borrowed by the current user
     * @returns Observable of borrowed books history
     */
    getUserBorrowHistory(): Observable<BorrowedBook[]> {
        return this.http.get<ApiResponse<ApiBorrowRecord[]>>(`${this.borrowUrl}/my/history`).pipe(
            map(response => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data.map(record => this.mapApiBorrowRecordToBorrowedBook(record));
                }
                return [];
            }),
            catchError(error => {
                console.error('Error fetching borrow history:', error);
                return of([]);
            })
        );
    }

    /**
     * Map API borrow record to frontend BorrowedBook model
     */
    private mapApiBorrowRecordToBorrowedBook(record: ApiBorrowRecord): BorrowedBook {
        return {
            bookId: record.bookCopy?.book?.publicId || '',
            borrowedDate: record.issueDate,
            dueDate: record.dueDate,
            returnedDate: record.returnDate || undefined
        };
    }
}

/**
 * Admin API service for book management operations
 * Uses mock data for admin operations until admin API endpoints are integrated
 */
@Injectable({
    providedIn: 'root'
})
export class AdminBookApiService {
    private readonly bookApiService = inject(BookApiService);

    /**
     * Search books for admin with client-side filtering
     * @param filters - Search criteria (title, author, category)
     * @param pageRequest - Pagination parameters
     * @returns Observable of paginated result of filtered books
     */
    searchBooksForAdmin(filters: BookSearchFilters, pageRequest?: PageRequest): Observable<PageResult<Book>> {
        return this.bookApiService.getAllBooks().pipe(
            map((books: Book[]) => {
                // Client-side filtering for admin
                let filtered = [...books];

                if (filters.title?.trim()) {
                    const titleQuery = filters.title.toLowerCase().trim();
                    filtered = filtered.filter((book: Book) =>
                        book.title.toLowerCase().includes(titleQuery)
                    );
                }

                if (filters.author?.trim()) {
                    const authorQuery = filters.author.toLowerCase().trim();
                    filtered = filtered.filter((book: Book) =>
                        book.author.toLowerCase().includes(authorQuery)
                    );
                }

                if (filters.category?.trim()) {
                    filtered = filtered.filter((book: Book) =>
                        book.category === filters.category
                    );
                }

                return this.bookApiService.paginateClientSide(filtered, pageRequest);
            })
        );
    }

    /**
     * Check if a book can be edited (mock: always returns true for now)
     * @param bookId - The book ID to check
     * @returns Observable of boolean indicating if book can be edited
     */
    canEditBook(bookId: string): Observable<boolean> {
        // TODO: Implement actual API call when admin endpoint is available
        return of(true);
    }

    /**
     * Get list of members currently borrowing a book (mock: returns empty for now)
     * @param bookId - The book ID
     * @returns Observable of array of borrowers
     */
    getBookBorrowers(bookId: string): Observable<BookBorrower[]> {
        // TODO: Implement actual API call when admin endpoint is available
        return of([]);
    }

    /**
     * Update book details (mock implementation)
     * @param bookId - The book ID to update
     * @param updateData - The updated book information
     * @returns Observable of update result
     */
    updateBook(bookId: string, updateData: BookUpdateRequest): Observable<UpdateResult> {
        // TODO: Implement actual API call when admin endpoint is available
        // For now, return a mock success response
        return of({
            success: true,
            message: `Book ${bookId} updated successfully (mock).`,
            book: {
                bookId,
                title: updateData.title,
                author: updateData.author,
                category: updateData.category,
                description: updateData.description,
                totalCopies: 5,
                availabilityStatus: AvailabilityStatus.AVAILABLE
            }
        });
    }
}
