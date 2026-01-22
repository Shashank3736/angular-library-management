import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { BookApiService } from '../books/api';
import { BorrowedBook, Book, AvailabilityStatus } from '../books/models';

interface ExtendedBorrowedBook extends BorrowedBook {
    book: Book;
}

@Component({
    selector: 'app-reservations',
    imports: [CommonModule],
    providers: [DatePipe],
    templateUrl: './reservations.html',
    styleUrl: './reservations.css',
})
export class Reservations implements OnInit {
    private readonly STORAGE_KEY_CURRENT = 'reservations_currently_borrowed';
    private readonly STORAGE_KEY_HISTORY = 'reservations_borrowing_history';

    currentlyBorrowed: ExtendedBorrowedBook[] = [];
    borrowingHistory: ExtendedBorrowedBook[] = [];
    isLoading = true;

    constructor(private cdr: ChangeDetectorRef) { }

    ngOnInit() {
        this.loadData();
    }

    private loadData() {
        this.isLoading = true;

        // Try to load from local storage
        const savedCurrent = localStorage.getItem(this.STORAGE_KEY_CURRENT);
        const savedHistory = localStorage.getItem(this.STORAGE_KEY_HISTORY);

        if (savedCurrent && savedHistory) {
            // Load from local storage
            this.currentlyBorrowed = JSON.parse(savedCurrent);
            this.borrowingHistory = JSON.parse(savedHistory);
        } else {
            // Initialize with mock data
            this.initializeMockData();
            // Save to local storage
            this.saveToLocalStorage();
        }

        this.isLoading = false;
        this.cdr.markForCheck();
    }

    private initializeMockData() {
        const now = new Date();
        const fifteenDaysFromNow = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
        const tenDaysAgo = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const twentyDaysAgo = new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000);
        const fortyFiveDaysAgo = new Date(now.getTime() - 45 * 24 * 60 * 60 * 1000);
        const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

        // Currently borrowed books
        this.currentlyBorrowed = [
            {
                bookId: 'BOOK001',
                borrowedDate: tenDaysAgo.toISOString(),
                dueDate: fifteenDaysFromNow.toISOString(),
                book: {
                    id: 1,
                    publicId: 'BOOK001',
                    bookTitle: 'The Great Gatsby',
                    bookId: 'BOOK001',
                    title: 'The Great Gatsby',
                    author: 'F. Scott Fitzgerald',
                    category: 'Classic Literature',
                    description: 'A classic American novel set in the Jazz Age',
                    totalCopies: 5,
                    availabilityStatus: AvailabilityStatus.AVAILABLE
                }
            },
            {
                bookId: 'BOOK002',
                borrowedDate: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
                dueDate: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000).toISOString(),
                book: {
                    id: 2,
                    publicId: 'BOOK002',
                    bookTitle: 'Clean Code',
                    bookId: 'BOOK002',
                    title: 'Clean Code',
                    author: 'Robert C. Martin',
                    category: 'Programming',
                    description: 'A handbook of agile software craftsmanship',
                    totalCopies: 3,
                    availabilityStatus: AvailabilityStatus.AVAILABLE
                }
            }
        ];

        // Borrowing history (returned books)
        this.borrowingHistory = [
            {
                bookId: 'BOOK003',
                borrowedDate: fortyFiveDaysAgo.toISOString(),
                dueDate: thirtyDaysAgo.toISOString(),
                returnedDate: twentyDaysAgo.toISOString(),
                book: {
                    id: 3,
                    publicId: 'BOOK003',
                    bookTitle: '1984',
                    bookId: 'BOOK003',
                    title: '1984',
                    author: 'George Orwell',
                    category: 'Dystopian Fiction',
                    description: 'A classic dystopian social science fiction novel',
                    totalCopies: 4,
                    availabilityStatus: AvailabilityStatus.AVAILABLE
                }
            },
            {
                bookId: 'BOOK004',
                borrowedDate: sixtyDaysAgo.toISOString(),
                dueDate: fortyFiveDaysAgo.toISOString(),
                returnedDate: fortyFiveDaysAgo.toISOString(),
                book: {
                    id: 4,
                    publicId: 'BOOK004',
                    bookTitle: 'The Pragmatic Programmer',
                    bookId: 'BOOK004',
                    title: 'The Pragmatic Programmer',
                    author: 'Andrew Hunt, David Thomas',
                    category: 'Programming',
                    description: 'Your journey to mastery',
                    totalCopies: 2,
                    availabilityStatus: AvailabilityStatus.AVAILABLE
                }
            },
            {
                bookId: 'BOOK005',
                borrowedDate: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString(),
                dueDate: new Date(now.getTime() - 75 * 24 * 60 * 60 * 1000).toISOString(),
                returnedDate: new Date(now.getTime() - 70 * 24 * 60 * 60 * 1000).toISOString(),
                book: {
                    id: 5,
                    publicId: 'BOOK005',
                    bookTitle: 'To Kill a Mockingbird',
                    bookId: 'BOOK005',
                    title: 'To Kill a Mockingbird',
                    author: 'Harper Lee',
                    category: 'Classic Literature',
                    description: 'A gripping tale of racial injustice and childhood innocence',
                    totalCopies: 6,
                    availabilityStatus: AvailabilityStatus.AVAILABLE
                }
            }
        ];
    }

    private saveToLocalStorage() {
        localStorage.setItem(this.STORAGE_KEY_CURRENT, JSON.stringify(this.currentlyBorrowed));
        localStorage.setItem(this.STORAGE_KEY_HISTORY, JSON.stringify(this.borrowingHistory));
    }

    // Public method to add a new borrowed book (can be called from other components)
    public addBorrowedBook(borrowedBook: ExtendedBorrowedBook) {
        this.currentlyBorrowed.unshift(borrowedBook);
        this.saveToLocalStorage();
        this.cdr.markForCheck();
    }

    // Public method to return a book (move from current to history)
    public returnBook(bookId: string) {
        const index = this.currentlyBorrowed.findIndex(b => b.bookId === bookId);
        if (index !== -1) {
            const book = this.currentlyBorrowed[index];
            book.returnedDate = new Date().toISOString();
            this.borrowingHistory.unshift(book);
            this.currentlyBorrowed.splice(index, 1);
            this.saveToLocalStorage();
            this.cdr.markForCheck();
        }
    }
}

