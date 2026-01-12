import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { BookApiService } from '../books/api';
import { BorrowedBook, Book } from '../books/models';
import { forkJoin } from 'rxjs';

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
    currentlyBorrowed: ExtendedBorrowedBook[] = [];
    borrowingHistory: ExtendedBorrowedBook[] = [];
    isLoading = true;

    constructor(private cdr: ChangeDetectorRef) { }

    ngOnInit() {
        this.loadData();
    }

    private loadData() {
        this.isLoading = true;

        forkJoin({
            books: BookApiService.getAllBooks(),
            borrowed: BookApiService.getUserBorrowedBooks(),
            history: BookApiService.getUserBorrowHistory()
        }).subscribe({
            next: (data) => {
                const bookMap = new Map(data.books.content.map(b => [b.bookId, b]));

                this.currentlyBorrowed = data.borrowed
                    .map(b => this.mapToExtended(b, bookMap))
                    .filter((b): b is ExtendedBorrowedBook => !!b);

                this.borrowingHistory = data.history
                    .map(b => this.mapToExtended(b, bookMap))
                    .filter((b): b is ExtendedBorrowedBook => !!b);

                this.isLoading = false;
                this.cdr.markForCheck();
            },
            error: (err) => {
                console.error('Error loading reservations data:', err);
                this.isLoading = false;
                this.cdr.markForCheck();
            }
        });
    }

    private mapToExtended(borrowedBook: BorrowedBook, bookMap: Map<string, Book>): ExtendedBorrowedBook | null {
        const book = bookMap.get(borrowedBook.bookId);
        if (!book) return null;

        return {
            ...borrowedBook,
            book
        };
    }

    getDueDate(borrowedDate: string): Date {
        const date = new Date(borrowedDate);
        date.setDate(date.getDate() + 14); // 14 days borrowing period
        return date;
    }
}
