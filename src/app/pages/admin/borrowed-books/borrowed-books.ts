import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';

import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { AdminBorrowedBook, PageRequest } from '../../books/models';
import { AdminBorrowedBooksService, BorrowedBooksFilters, BOOK_CATEGORIES } from '../../books/api';
import { PopupService } from '../../../shared/services/popup.service';

@Component({
    selector: 'app-borrowed-books',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './borrowed-books.html',
    styleUrls: ['./borrowed-books.css'],
})
export class BorrowedBooks implements OnInit, OnDestroy {
    filterForm!: FormGroup;
    borrowedBooks: AdminBorrowedBook[] = [];
    isLoading = false;

    // Pagination
    currentPage = 0;
    pageSize = 10;
    totalElements = 0;
    totalPages = 0;

    categories = BOOK_CATEGORIES;

    private filterSubject = new Subject<BorrowedBooksFilters>();
    private filterSubscription?: Subscription;

    constructor(
        private fb: FormBuilder,
        private cdr: ChangeDetectorRef,
        private borrowedBooksService: AdminBorrowedBooksService,
        private popupService: PopupService
    ) { }

    ngOnInit() {
        this.initializeForm();
        this.setupFilterSearch();
        this.loadBorrowedBooks();
    }

    ngOnDestroy() {
        this.filterSubscription?.unsubscribe();
    }

    private initializeForm() {
        this.filterForm = this.fb.group({
            memberName: [''],
            category: [''],
            status: [''],
            startDate: [''],
            endDate: ['']
        });
    }

    private setupFilterSearch() {
        this.filterSubscription = this.filterSubject
            .pipe(
                debounceTime(400),
                distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr))
            )
            .subscribe(filters => {
                this.currentPage = 0;
                this.loadBorrowedBooks(filters);
            });
    }

    onFilterChange() {
        const filters = this.getFiltersFromForm();
        this.filterSubject.next(filters);
    }

    private getFiltersFromForm(): BorrowedBooksFilters {
        const formValue = this.filterForm.value;
        return {
            memberName: formValue.memberName?.trim() || undefined,
            category: formValue.category?.trim() || undefined,
            status: formValue.status?.trim() || undefined,
            startDate: formValue.startDate || undefined,
            endDate: formValue.endDate || undefined
        };
    }

    loadBorrowedBooks(filters: BorrowedBooksFilters = {}) {
        this.isLoading = true;
        this.cdr.markForCheck();

        const pageRequest: PageRequest = {
            page: this.currentPage,
            size: this.pageSize
        };

        this.borrowedBooksService.getAllBorrowedBooks(filters, pageRequest).subscribe({
            next: (pageResult) => {
                this.borrowedBooks = pageResult.content;
                this.totalElements = pageResult.totalElements;
                this.totalPages = pageResult.totalPages;
                this.isLoading = false;
                this.cdr.markForCheck();
            },
            error: (err) => {
                console.error('Error loading borrowed books:', err);
                // If endpoint doesn't exist, show empty state
                this.borrowedBooks = [];
                this.totalElements = 0;
                this.totalPages = 0;
                this.isLoading = false;
                this.cdr.markForCheck();
            }
        });
    }

    approveReturn(recordId: number) {
        this.popupService.confirm('Are you sure you want to approve this return?')
            .subscribe((confirmed) => {
                if (!confirmed) return;

                this.isLoading = true;
                this.cdr.markForCheck();

                this.borrowedBooksService.approveReturn(recordId).subscribe({
                    next: () => {
                        this.isLoading = false;
                        this.loadBorrowedBooks(this.getFiltersFromForm());
                        this.popupService.alert('Return approved successfully!', 'Success', 'success');
                    },
                    error: (err) => {
                        console.error('Error approving return:', err);
                        this.isLoading = false;
                        this.cdr.markForCheck();
                        this.popupService.alert('Failed to approve return. Please try again.', 'Error', 'error');
                    }
                });
            });
    }

    onPageChange(page: number) {
        if (page >= 0 && page < this.totalPages) {
            this.currentPage = page;
            this.loadBorrowedBooks(this.getFiltersFromForm());
        }
    }

    clearFilters() {
        this.filterForm.reset();
        this.currentPage = 0;
        this.loadBorrowedBooks();
    }

    formatDate(dateString?: string | null): string {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }

    isOverdue(dueDate?: string): boolean {
        if (!dueDate) return false;
        return new Date(dueDate) < new Date();
    }

    getPages(): number[] {
        const pages: number[] = [];
        const maxPagesToShow = 5;
        let startPage = Math.max(0, this.currentPage - Math.floor(maxPagesToShow / 2));
        let endPage = startPage + maxPagesToShow - 1;

        if (endPage >= this.totalPages) {
            endPage = this.totalPages - 1;
            startPage = Math.max(0, endPage - maxPagesToShow + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(i);
        }
        return pages;
    }
}
