import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { delay, map, catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
    Book,
    BookSearchFilters,
    PageRequest,
    PageResult,
    BookUpdateRequest,
    UpdateResult,
    BookBorrower,
    User,
    UserCreateRequest,
    BookDonation,
    DonationApprovalRequest,
    Complaint,
    ComplaintActionRequest,
    DashboardStats,
    BorrowedBook,
    AvailabilityStatus,
    AdminBorrowedBook,
    BorrowResult,
    ApiBook,
    ApiResponse,
    mapApiBookToBook,
    ApiBorrowRecord,
    BookCategory
} from './models';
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
    { value: 'PSYCHOLOGY', label: 'Psychology' },
    { value: 'PROGRAMMING', label: 'Programming' },
    { value: 'OTHER', label: 'Other' }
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
        const size = pageRequest?.size || 10;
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
            number: page,
            first: page === 0,
            last: page >= totalPages - 1,
            empty: content.length === 0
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
 * Admin API service for book management operations
 * Uses mock data for admin operations until admin API endpoints are integrated
 */
@Injectable({
    providedIn: 'root'
})
export class AdminBookApiService {
    private readonly bookApiService = inject(BookApiService);

    searchBooksForAdmin(filters: BookSearchFilters, pageRequest?: PageRequest): Observable<PageResult<Book>> {
        return this.bookApiService.getAllBooks().pipe(
            map((books: Book[]) => {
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

    canEditBook(bookId: string): Observable<boolean> {
        return of(true);
    }

    getBookBorrowers(bookId: string): Observable<BookBorrower[]> {
        return of([]);
    }

    updateBook(bookId: string, updateData: BookUpdateRequest): Observable<UpdateResult> {
        return of({
            success: true,
            message: `Book ${bookId} updated successfully (mock).`,
            book: {
                id: 1,
                publicId: bookId,
                bookId: bookId,
                bookTitle: updateData.title,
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

@Injectable({
    providedIn: 'root'
})
export class AdminBookService {
    private apiUrl = `${environment.apiBaseUrl}/admin`;

    constructor(private http: HttpClient) { }

    getAllBooks(pageRequest: PageRequest): Observable<PageResult<Book>> {
        let params = new HttpParams()
            .set('page', pageRequest.page.toString())
            .set('size', pageRequest.size.toString());

        if (pageRequest.sort) {
            params = params.set('sortBy', pageRequest.sort);
        }
        if (pageRequest.direction) {
            params = params.set('direction', pageRequest.direction);
        }

        return this.http.get<any>(`${this.apiUrl}/books`, { params }).pipe(
            map(response => response.data)
        );
    }

    searchBooks(filters: BookSearchFilters, pageRequest: PageRequest): Observable<PageResult<Book>> {
        return this.http.get<any>(`${this.apiUrl}/books`, {
            params: new HttpParams()
                .set('page', '0')
                .set('size', '1000')
        }).pipe(
            map(response => {
                let books: Book[] = response.data?.content || [];

                if (filters.title) {
                    const titleLower = filters.title.toLowerCase();
                    books = books.filter(b => b.bookTitle?.toLowerCase().includes(titleLower));
                }
                if (filters.author) {
                    const authorLower = filters.author.toLowerCase();
                    books = books.filter(b => {
                        const authorName = b.author || (b.authors && b.authors.length > 0 ? b.authors.map((a: any) => a.name).join(', ') : '');
                        return authorName.toLowerCase().includes(authorLower);
                    });
                }
                if (filters.category) {
                    books = books.filter(b => b.category === filters.category);
                }
                if (filters.bookId) {
                    const idLower = filters.bookId.toLowerCase();
                    books = books.filter(b => b.publicId?.toLowerCase().includes(idLower));
                }

                const start = pageRequest.page * pageRequest.size;
                const end = start + pageRequest.size;
                const paginatedBooks = books.slice(start, end);

                return {
                    content: paginatedBooks,
                    totalElements: books.length,
                    totalPages: Math.ceil(books.length / pageRequest.size),
                    size: pageRequest.size,
                    number: pageRequest.page,
                    first: pageRequest.page === 0,
                    last: pageRequest.page >= Math.ceil(books.length / pageRequest.size) - 1,
                    empty: paginatedBooks.length === 0
                };
            })
        );
    }

    getBookBorrowers(bookId: number): Observable<BookBorrower[]> {
        return this.http.get<any>(`${this.apiUrl}/books/${bookId}/borrowers`).pipe(
            map(response => response.data)
        );
    }

    canEditBook(bookId: number): Observable<boolean> {
        return this.http.get<any>(`${this.apiUrl}/books/${bookId}/can-edit`).pipe(
            map(response => response.data)
        );
    }

    updateBook(bookId: number, updateData: BookUpdateRequest): Observable<UpdateResult> {
        return this.http.put<any>(`${this.apiUrl}/books/${bookId}`, updateData).pipe(
            map(response => {
                return {
                    success: response.success,
                    message: response.message,
                    book: response.data
                };
            })
        );
    }

    addBook(bookData: any): Observable<UpdateResult> {
        return this.http.post<any>(`${this.apiUrl}/books`, bookData).pipe(
            map(response => {
                return {
                    success: response.success !== false,
                    message: response.message || 'Book added successfully',
                    book: response.data
                };
            })
        );
    }

    deleteBook(bookId: number): Observable<any> {
        return this.http.delete<any>(`${this.apiUrl}/books/${bookId}`);
    }
}

@Injectable({
    providedIn: 'root'
})
export class AdminUserService {
    private apiUrl = `${environment.apiBaseUrl}/admin/users`;

    constructor(private http: HttpClient) { }

    getAllUsers(pageRequest: PageRequest): Observable<PageResult<User>> {
        let params = new HttpParams()
            .set('page', pageRequest.page.toString())
            .set('size', pageRequest.size.toString());

        if (pageRequest.sort) {
            params = params.set('sortBy', pageRequest.sort);
        }
        if (pageRequest.direction) {
            params = params.set('direction', pageRequest.direction);
        }

        return this.http.get<any>(this.apiUrl, { params }).pipe(
            map(response => response.data)
        );
    }

    searchUsers(name: string, pageRequest: PageRequest): Observable<PageResult<User>> {
        const params = new HttpParams()
            .set('name', name)
            .set('page', pageRequest.page.toString())
            .set('size', pageRequest.size.toString());

        return this.http.get<any>(`${this.apiUrl}/search`, { params }).pipe(
            map(response => response.data)
        );
    }

    deleteUser(publicId: string): Observable<any> {
        return this.http.delete<any>(`${this.apiUrl}/${publicId}`);
    }

    addUser(userData: UserCreateRequest): Observable<any> {
        return this.http.post<any>(this.apiUrl, userData);
    }

    updateUserRole(publicId: string, role: string): Observable<any> {
        const params = new HttpParams().set('role', role);
        return this.http.put<any>(`${this.apiUrl}/${publicId}/role`, null, { params });
    }

    toggleDefaulter(publicId: string, isDefaulter: boolean): Observable<any> {
        const params = new HttpParams().set('isDefaulter', isDefaulter.toString());
        return this.http.put<any>(`${this.apiUrl}/${publicId}/defaulter`, null, { params });
    }
}

@Injectable({
    providedIn: 'root'
})
export class AdminDonationService {
    private apiUrl = `${environment.apiBaseUrl}/admin/donations`;

    constructor(private http: HttpClient) { }

    getPendingDonations(): Observable<BookDonation[]> {
        return this.http.get<any>(this.apiUrl).pipe(
            map(response => response.data)
        );
    }

    getAllDonations(pageRequest: PageRequest): Observable<PageResult<BookDonation>> {
        const params = new HttpParams()
            .set('page', pageRequest.page.toString())
            .set('size', pageRequest.size.toString());

        return this.http.get<any>(`${this.apiUrl}/all`, { params }).pipe(
            map(response => response.data)
        );
    }

    approveDonation(donationId: number, approvalDetail: DonationApprovalRequest): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/${donationId}/approve`, approvalDetail);
    }

    rejectDonation(donationId: number, adminNotes: string): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/${donationId}/reject`, adminNotes);
    }
}

export interface ComplaintFilters {
    searchTerm?: string;
    category?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
}

@Injectable({
    providedIn: 'root'
})
export class AdminComplaintService {
    private apiUrl = `${environment.apiBaseUrl}/admin/complaints`;

    constructor(private http: HttpClient) { }

    getAllComplaints(filters: ComplaintFilters, pageRequest: PageRequest): Observable<PageResult<Complaint>> {
        let params = new HttpParams()
            .set('page', pageRequest.page.toString())
            .set('size', pageRequest.size.toString())
            .set('sortBy', pageRequest.sort || 'createdAt')
            .set('direction', pageRequest.direction || 'desc');

        if (filters.searchTerm) params = params.set('searchTerm', filters.searchTerm);
        if (filters.category) params = params.set('category', filters.category);
        if (filters.status) params = params.set('status', filters.status);
        if (filters.startDate) params = params.set('startDate', filters.startDate);
        if (filters.endDate) params = params.set('endDate', filters.endDate);

        return this.http.get<any>(this.apiUrl, { params }).pipe(
            map(response => response.data)
        );
    }

    getEscalatedComplaints(filters: ComplaintFilters, pageRequest: PageRequest): Observable<PageResult<Complaint>> {
        let params = new HttpParams()
            .set('page', pageRequest.page.toString())
            .set('size', pageRequest.size.toString())
            .set('sortBy', pageRequest.sort || 'createdAt')
            .set('direction', pageRequest.direction || 'desc');

        if (filters.searchTerm) params = params.set('searchTerm', filters.searchTerm);
        if (filters.category) params = params.set('category', filters.category);
        if (filters.status) params = params.set('status', filters.status);
        if (filters.startDate) params = params.set('startDate', filters.startDate);
        if (filters.endDate) params = params.set('endDate', filters.endDate);

        return this.http.get<any>(`${this.apiUrl}/escalated`, { params }).pipe(
            map(response => response.data)
        );
    }

    getAssignedComplaints(pageRequest: PageRequest): Observable<PageResult<Complaint>> {
        const params = new HttpParams()
            .set('page', pageRequest.page.toString())
            .set('size', pageRequest.size.toString())
            .set('sortBy', pageRequest.sort || 'createdAt')
            .set('direction', pageRequest.direction || 'desc');

        return this.http.get<any>(`${environment.apiBaseUrl}/staff/complaints`, { params }).pipe(
            map(response => response.data)
        );
    }

    resolveComplaint(complaintId: string, action: ComplaintActionRequest): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/${complaintId}/resolve`, action);
    }

    rejectComplaint(complaintId: string, action: ComplaintActionRequest): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/${complaintId}/reject`, action);
    }

    getComplaintDetails(complaintId: string): Observable<Complaint> {
        return this.http.get<any>(`${this.apiUrl}/${complaintId}`).pipe(
            map(response => response.data)
        );
    }
}

@Injectable({
    providedIn: 'root'
})
export class AdminDashboardService {
    private apiUrl = `${environment.apiBaseUrl}/admin/dashboard`;

    constructor(private http: HttpClient) { }

    getStats(): Observable<DashboardStats> {
        return this.http.get<any>(this.apiUrl).pipe(
            map(response => response.data)
        );
    }
}

export interface BorrowedBooksFilters {
    memberName?: string;
    category?: string;
    startDate?: string;
    endDate?: string;
}

@Injectable({
    providedIn: 'root'
})
export class AdminBorrowedBooksService {
    private apiUrl = `${environment.apiBaseUrl}/admin/borrowed-books`;

    constructor(private http: HttpClient) { }

    getAllBorrowedBooks(filters: BorrowedBooksFilters, pageRequest: PageRequest): Observable<PageResult<AdminBorrowedBook>> {
        let params = new HttpParams()
            .set('page', pageRequest.page.toString())
            .set('size', pageRequest.size.toString());

        if (filters.memberName) params = params.set('memberName', filters.memberName);
        if (filters.category) params = params.set('category', filters.category);
        if (filters.startDate) params = params.set('startDate', filters.startDate);
        if (filters.endDate) params = params.set('endDate', filters.endDate);

        return this.http.get<any>(this.apiUrl, { params }).pipe(
            map(response => response.data || { content: [], totalElements: 0, totalPages: 0, size: pageRequest.size, number: pageRequest.page, first: pageRequest.page === 0, last: false, empty: true })
        );
    }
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
