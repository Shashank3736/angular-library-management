import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { Book, BookSearchFilters, AvailabilityStatus, BookCategory, BorrowResult, BorrowedBook, PageRequest, PageResult } from './models';

/**
 * Mock book data - you can easily update this in the future
 */
const MOCK_BOOKS: Book[] = [
    {
        bookId: 'B001',
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        category: 'Fiction',
        availabilityStatus: AvailabilityStatus.AVAILABLE,
    },
    {
        bookId: 'B002',
        title: 'To Kill a Mockingbird',
        author: 'Harper Lee',
        category: 'Fiction',
        availabilityStatus: AvailabilityStatus.BORROWED,
        borrowedUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
    },
    {
        bookId: 'B003',
        title: '1984',
        author: 'George Orwell',
        category: 'Science Fiction',
        availabilityStatus: AvailabilityStatus.UNAVAILABLE,
    },
    {
        bookId: 'B004',
        title: 'Pride and Prejudice',
        author: 'Jane Austen',
        category: 'Romance',
        availabilityStatus: AvailabilityStatus.AVAILABLE,
    },
    {
        bookId: 'B005',
        title: 'The Catcher in the Rye',
        author: 'J.D. Salinger',
        category: 'Fiction',
        availabilityStatus: AvailabilityStatus.BORROWED,
        borrowedUntil: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days from now
    },
    {
        bookId: 'B006',
        title: 'The Hobbit',
        author: 'J.R.R. Tolkien',
        category: 'Fantasy',
        availabilityStatus: AvailabilityStatus.AVAILABLE,
    },
    {
        bookId: 'B007',
        title: 'Harry Potter and the Philosopher\'s Stone',
        author: 'J.K. Rowling',
        category: 'Fantasy',
        availabilityStatus: AvailabilityStatus.AVAILABLE,
    },
    {
        bookId: 'B008',
        title: 'The Da Vinci Code',
        author: 'Dan Brown',
        category: 'Mystery',
        availabilityStatus: AvailabilityStatus.UNAVAILABLE,
    },
    {
        bookId: 'B009',
        title: 'A Brief History of Time',
        author: 'Stephen Hawking',
        category: 'Science',
        availabilityStatus: AvailabilityStatus.AVAILABLE,
    },
    {
        bookId: 'B010',
        title: 'The Art of War',
        author: 'Sun Tzu',
        category: 'Philosophy',
        availabilityStatus: AvailabilityStatus.BORROWED,
        borrowedUntil: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days from now
    },
    {
        bookId: 'B011',
        title: 'Sapiens',
        author: 'Yuval Noah Harari',
        category: 'History',
        availabilityStatus: AvailabilityStatus.AVAILABLE,
    },
    {
        bookId: 'B012',
        title: 'The Lord of the Rings',
        author: 'J.R.R. Tolkien',
        category: 'Fantasy',
        availabilityStatus: AvailabilityStatus.AVAILABLE,
    },
    {
        bookId: 'B013',
        title: 'Brave New World',
        author: 'Aldous Huxley',
        category: 'Science Fiction',
        availabilityStatus: AvailabilityStatus.UNAVAILABLE,
    },
    {
        bookId: 'B014',
        title: 'The Alchemist',
        author: 'Paulo Coelho',
        category: 'Fiction',
        availabilityStatus: AvailabilityStatus.AVAILABLE,
    },
    {
        bookId: 'B015',
        title: 'Think and Grow Rich',
        author: 'Napoleon Hill',
        category: 'Self-Help',
        availabilityStatus: AvailabilityStatus.BORROWED,
        borrowedUntil: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days from now
    },
];

/**
 * Available book categories
 */
export const BOOK_CATEGORIES: BookCategory[] = [
    { value: 'Fiction', label: 'Fiction' },
    { value: 'Science Fiction', label: 'Science Fiction' },
    { value: 'Fantasy', label: 'Fantasy' },
    { value: 'Mystery', label: 'Mystery' },
    { value: 'Romance', label: 'Romance' },
    { value: 'Science', label: 'Science' },
    { value: 'Philosophy', label: 'Philosophy' },
    { value: 'History', label: 'History' },
    { value: 'Self-Help', label: 'Self-Help' },
];

/**
 * Mock API service for book operations
 * This simulates async behavior and can be easily replaced with real HTTP calls
 */
export class BookApiService {
    /**
     * Search books based on provided filters
     * @param filters - Search criteria (author, title, category, bookId)
     * @param pageRequest - Pagination parameters
     * @returns Observable of paginated result of filtered books
     */
    static searchBooks(filters: BookSearchFilters, pageRequest?: PageRequest): Observable<PageResult<Book>> {
        const filtered = this.filterBooks(filters);
        const paginated = this.paginate(filtered, pageRequest);
        // Simulate network delay (300ms)
        return of(paginated).pipe(delay(300));
    }

    /**
     * Get a single book by ID
     * @param bookId - The book ID to search for
     * @returns Observable of the book or undefined
     */
    static getBookById(bookId: string): Observable<Book | undefined> {
        const book = MOCK_BOOKS.find(b => b.bookId === bookId);
        return of(book).pipe(delay(200));
    }

    /**
     * Get all books
     * @param pageRequest - Pagination parameters
     * @returns Observable of paginated result of all books
     */
    static getAllBooks(pageRequest?: PageRequest): Observable<PageResult<Book>> {
        const paginated = this.paginate([...MOCK_BOOKS], pageRequest);
        return of(paginated).pipe(delay(300));
    }

    /**
     * Filter books based on search criteria
     * @param filters - Search filters
     * @returns Filtered array of books
     */
    private static filterBooks(filters: BookSearchFilters): Book[] {
        let results = [...MOCK_BOOKS];

        // Filter by book ID (exact match)
        if (filters.bookId?.trim()) {
            results = results.filter(book =>
                book.bookId.toLowerCase() === filters.bookId!.toLowerCase().trim()
            );
        }

        // Filter by title (partial match, case-insensitive)
        if (filters.title?.trim()) {
            const titleQuery = filters.title.toLowerCase().trim();
            results = results.filter(book =>
                book.title.toLowerCase().includes(titleQuery)
            );
        }

        // Filter by author (partial match, case-insensitive)
        if (filters.author?.trim()) {
            const authorQuery = filters.author.toLowerCase().trim();
            results = results.filter(book =>
                book.author.toLowerCase().includes(authorQuery)
            );
        }

        // Filter by category (exact match)
        if (filters.category?.trim()) {
            results = results.filter(book =>
                book.category === filters.category
            );
        }

        return results;
    }

    /**
     * Paginate the results
     * @param items - Array of items to paginate
     * @param pageRequest - Pagination parameters
     * @returns PageResult containing the slice of items and metadata
     */
    private static paginate<T>(items: T[], pageRequest?: PageRequest): PageResult<T> {
        const page = pageRequest?.page || 0;
        const size = pageRequest?.size || 1000; // Default to return all if no pagination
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
    static getUserBorrowedBookIds(): Observable<Set<string>> {
        return of(new Set(USER_BORROWED_BOOKS.map(b => b.bookId))).pipe(delay(100));
    }

    /**
     * Get the list of books borrowed by the current user
     * @returns Observable of borrowed books
     */
    static getUserBorrowedBooks(): Observable<BorrowedBook[]> {
        return of([...USER_BORROWED_BOOKS]).pipe(delay(200));
    }

    /**
     * Get the history of books borrowed by the current user
     * @returns Observable of borrowed books history
     */
    static getUserBorrowHistory(): Observable<BorrowedBook[]> {
        return of([...USER_BORROW_HISTORY]).pipe(delay(200));
    }

    /**
     * Check if the current user has already borrowed a specific book
     * @param bookId - The book ID to check
     * @returns Observable of boolean
     */
    static isBookBorrowedByUser(bookId: string): Observable<boolean> {
        const isBorrowed = USER_BORROWED_BOOKS.some(b => b.bookId === bookId);
        return of(isBorrowed).pipe(delay(100));
    }

    /**
     * Borrow a book for the current user
     * @param bookId - The book ID to borrow
     * @returns Observable of borrow result
     */
    static borrowBook(bookId: string): Observable<BorrowResult> {
        // Import FineApiService dynamically to avoid circular dependencies
        // In a real app, this would be handled by dependency injection
        // For now, we'll use a simple check

        // Check if user has unpaid fines (this should be called from the component level)
        // The component should check before calling this method

        // Check if already borrowed by user
        if (USER_BORROWED_BOOKS.some(b => b.bookId === bookId)) {
            return of({
                success: false,
                message: 'You have already borrowed this book.'
            }).pipe(delay(300));
        }

        // Find the book
        const bookIndex = MOCK_BOOKS.findIndex(b => b.bookId === bookId);
        if (bookIndex === -1) {
            return of({
                success: false,
                message: 'Book not found.'
            }).pipe(delay(300));
        }

        const book = MOCK_BOOKS[bookIndex];

        // Check if book is available
        if (book.availabilityStatus !== AvailabilityStatus.AVAILABLE) {
            return of({
                success: false,
                message: 'This book is not available for borrowing.'
            }).pipe(delay(300));
        }

        // Borrow the book - update status and add to user's borrowed list
        MOCK_BOOKS[bookIndex] = {
            ...book,
            availabilityStatus: AvailabilityStatus.BORROWED,
            borrowedUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString() // 14 days from now
        };

        USER_BORROWED_BOOKS.push({
            bookId: bookId,
            borrowedDate: new Date().toISOString()
        });

        return of({
            success: true,
            message: 'Book borrowed successfully! Due date is in 14 days.',
            book: MOCK_BOOKS[bookIndex]
        }).pipe(delay(500));
    }
}

/**
 * Mock data for books borrowed by the current user
 * In a real app, this would come from the backend based on user session
 */
const USER_BORROWED_BOOKS: BorrowedBook[] = [];

/**
 * Mock data for book borrowing history
 */
const USER_BORROW_HISTORY: BorrowedBook[] = [
    {
        bookId: 'B001',
        borrowedDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days ago
        returnedDate: new Date(Date.now() - 16 * 24 * 60 * 60 * 1000).toISOString() // 16 days ago
    },
    {
        bookId: 'B003',
        borrowedDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(), // 60 days ago
        returnedDate: new Date(Date.now() - 53 * 24 * 60 * 60 * 1000).toISOString() // 53 days ago
    }
];
