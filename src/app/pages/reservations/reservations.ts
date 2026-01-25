import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { BookApiService } from '../books/api';
import { BorrowedBook, Book, AvailabilityStatus, ApiBorrowRecord, mapApiBookToBook } from '../books/models';

interface ExtendedBorrowedBook extends BorrowedBook {
    book: Book;
    status?: string;
}

@Component({
    selector: 'app-reservations',
    imports: [CommonModule],
    providers: [DatePipe],
    templateUrl: './reservations.html',
    styleUrl: './reservations.css',
})
export class Reservations implements OnInit {
    currentlyBorrowed: ExtendedBorrowedBook[] = [];
    borrowingHistory: ExtendedBorrowedBook[] = [];
    isLoading = true;
    private readonly bookApiService = inject(BookApiService);

    ngOnInit() {
        this.loadData();
    }

    onReturnBook(bookId: string) {
        if (!confirm('Are you sure you want to return this book?')) {
            return;
        }

        this.isLoading = true;
        this.bookApiService.returnBook(bookId).subscribe({
            next: (result) => {
                if (result.success) {
                    alert(result.message);
                    this.loadData(); // Refresh list to show updated status
                } else {
                    alert(result.message);
                    this.isLoading = false;
                }
            },
            error: (error) => {
                console.error('Error returning book:', error);
                alert('An error occurred while returning the book.');
                this.isLoading = false;
            }
        });
    }

    private loadData() {
        this.isLoading = true;

        // Fetch currently borrowed books from API
        this.bookApiService.getUserBorrowedBooksRaw().subscribe({
            next: (borrowedBooks) => {
                this.currentlyBorrowed = borrowedBooks
                    .map(record => ({
                        bookId: record.book?.publicId || '',
                        borrowedDate: record.borrowedDate || record.issueDate,
                        dueDate: record.dueDate,
                        returnDate: record.returnDate || undefined,
                        status: record.status,
                        book: mapApiBookToBook(record.book)
                    }));
                this.isLoading = false;
            },
            error: (error) => {
                console.error('Error fetching borrowed books:', error);
                this.currentlyBorrowed = [];
                this.isLoading = false;
            }
        });

        // Fetch borrowing history from API
        this.bookApiService.getUserBorrowHistoryRaw().subscribe({
            next: (historyBooks) => {
                this.borrowingHistory = historyBooks
                    .filter(record => record.status !== 'BORROWED' && record.status !== 'RETURN_INITIATED')
                    .map(record => ({
                        bookId: record.book?.publicId || '',
                        borrowedDate: record.borrowedDate || record.issueDate,
                        dueDate: record.dueDate,
                        returnDate: record.returnDate || undefined,
                        book: mapApiBookToBook(record.book)
                    }));
            },
            error: (error) => {
                console.error('Error fetching borrow history:', error);
                this.borrowingHistory = [];
            }
        });
    }

}

