import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Book, BookSearchFilters, BookUpdateRequest, BookBorrower, PageResult, UpdateResult } from '../../books/models';
import { AdminBookApiService, BOOK_CATEGORIES } from '../../books/api';

interface ModalState {
    isOpen: boolean;
    type: 'edit' | 'borrowers' | 'confirm' | 'message' | null;
    title: string;
    message: string;
}

@Component({
    selector: 'app-book-management',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './book-management.html',
    styleUrl: './book-management.css',
})
export class BookManagement implements OnInit, OnDestroy {
    private readonly fb = inject(FormBuilder);
    private readonly cdr = inject(ChangeDetectorRef);
    private readonly adminBookApiService = inject(AdminBookApiService);

    searchForm!: FormGroup;
    editForm!: FormGroup;
    books: Book[] = [];
    isLoading = false;
    categories = BOOK_CATEGORIES;

    // Pagination state
    currentPage = 0;
    pageSize = 12;
    totalElements = 0;
    totalPages = 0;

    // Modal state
    modalState: ModalState = {
        isOpen: false,
        type: null,
        title: '',
        message: ''
    };

    // Selected book for editing or viewing borrowers
    selectedBook: Book | null = null;

    // Borrowers list
    borrowers: BookBorrower[] = [];
    isLoadingBorrowers = false;

    // Loading state for actions
    isSaving = false;

    // Pending update data (for confirmation)
    pendingUpdateData: BookUpdateRequest | null = null;

    private searchSubject = new Subject<BookSearchFilters>();
    private searchSubscription?: Subscription;


    ngOnInit() {
        this.initializeForms();
        this.setupRealtimeSearch();
        this.loadAllBooks();
    }

    ngOnDestroy() {
        this.searchSubscription?.unsubscribe();
    }

    /**
     * Initialize the search and edit forms
     */
    private initializeForms() {
        this.searchForm = this.fb.group({
            title: [''],
            author: [''],
            category: ['']
        });

        this.editForm = this.fb.group({
            bookId: [{ value: '', disabled: true }], // Non-editable
            title: ['', Validators.required],
            author: ['', Validators.required],
            category: ['', Validators.required],
            description: ['', Validators.required]
        });
    }

    /**
     * Setup real-time search with debouncing
     */
    private setupRealtimeSearch() {
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(400),
                distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr))
            )
            .subscribe(filters => {
                this.currentPage = 0;
                this.performSearch(filters);
            });
    }

    /**
     * Load all books initially
     */
    private loadAllBooks() {
        this.performSearch({});
    }

    /**
     * Handle form value changes for real-time search
     */
    onFormChange() {
        const filters = this.getFiltersFromForm();
        if (this.hasAnyFilterValue(filters)) {
            this.searchSubject.next(filters);
        } else {
            this.currentPage = 0;
            this.loadAllBooks();
        }
    }

    /**
     * Handle page change
     */
    onPageChange(page: number) {
        if (page >= 0 && page < this.totalPages && page !== this.currentPage) {
            this.currentPage = page;
            this.performSearch(this.getFiltersFromForm());
        }
    }

    /**
     * Get array of page numbers for pagination controls
     */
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

    /**
     * Get filters from form values
     */
    private getFiltersFromForm(): BookSearchFilters {
        const formValue = this.searchForm.value;
        return {
            title: formValue.title?.trim() || undefined,
            author: formValue.author?.trim() || undefined,
            category: formValue.category?.trim() || undefined
        };
    }

    /**
     * Check if any filter has a value
     */
    private hasAnyFilterValue(filters: BookSearchFilters): boolean {
        return !!(filters.title || filters.author || filters.category);
    }

    /**
     * Perform the actual search
     */
    private performSearch(filters: BookSearchFilters) {
        this.isLoading = true;
        this.cdr.markForCheck();

        this.adminBookApiService.searchBooksForAdmin(filters, { page: this.currentPage, size: this.pageSize }).subscribe({
            next: (pageResult: PageResult<Book>) => {
                this.books = pageResult.content;
                this.totalElements = pageResult.totalElements;
                this.totalPages = pageResult.totalPages;
                this.isLoading = false;
                this.cdr.markForCheck();
            },
            error: (error: unknown) => {
                console.error('Error searching books:', error);
                this.isLoading = false;
                this.cdr.markForCheck();
            }
        });
    }

    /**
     * Clear all search filters
     */
    clearFilters() {
        this.searchForm.reset();
        this.currentPage = 0;
        this.loadAllBooks();
    }

    /**
     * Open edit modal for a book
     */
    openEditModal(book: Book) {
        // First check if book can be edited
        this.adminBookApiService.canEditBook(book.bookId).subscribe({
            next: (canEdit: boolean) => {
                if (!canEdit) {
                    this.showMessageModal(
                        'Cannot Edit Book',
                        'This book is currently borrowed by members and cannot be edited until all copies are returned.'
                    );
                } else {
                    this.selectedBook = book;
                    this.editForm.patchValue({
                        bookId: book.bookId,
                        title: book.title,
                        author: book.author,
                        category: book.category,
                        description: book.description
                    });
                    this.modalState = {
                        isOpen: true,
                        type: 'edit',
                        title: 'Edit Book Details',
                        message: ''
                    };
                    this.cdr.markForCheck();
                }
            },
            error: (err: unknown) => {
                console.error('Error checking edit permission:', err);
                this.showMessageModal('Error', 'Unable to check edit permission. Please try again.');
            }
        });
    }

    /**
     * Handle edit form submission
     */
    onEditSubmit() {
        if (this.editForm.invalid || !this.selectedBook) return;

        const updateData: BookUpdateRequest = {
            title: this.editForm.value.title,
            author: this.editForm.value.author,
            category: this.editForm.value.category,
            description: this.editForm.value.description
        };

        this.pendingUpdateData = updateData;

        // Show confirmation modal
        this.modalState = {
            isOpen: true,
            type: 'confirm',
            title: 'Confirm Update',
            message: `Are you sure you want to update the details for "${this.selectedBook.title}"?`
        };
        this.cdr.markForCheck();
    }

    /**
     * Confirm and execute the update
     */
    confirmUpdate() {
        if (!this.selectedBook || !this.pendingUpdateData || this.isSaving) return;

        this.isSaving = true;
        this.cdr.markForCheck();

        this.adminBookApiService.updateBook(this.selectedBook.bookId, this.pendingUpdateData).subscribe({
            next: (result: UpdateResult) => {
                this.isSaving = false;
                if (result.success) {
                    // Update the book in the list
                    const bookIndex = this.books.findIndex(b => b.bookId === this.selectedBook!.bookId);
                    if (bookIndex !== -1 && result.book) {
                        this.books[bookIndex] = result.book;
                    }

                    this.showMessageModal('Success', result.message);
                    this.pendingUpdateData = null;
                } else {
                    this.showMessageModal('Update Failed', result.message);
                }
                this.cdr.markForCheck();
            },
            error: (error: unknown) => {
                console.error('Error updating book:', error);
                this.isSaving = false;
                this.showMessageModal('Error', 'An error occurred while updating the book. Please try again.');
                this.cdr.markForCheck();
            }
        });
    }

    /**
     * Cancel update confirmation
     */
    cancelUpdate() {
        this.pendingUpdateData = null;
        // Go back to edit modal
        if (this.selectedBook) {
            this.modalState = {
                isOpen: true,
                type: 'edit',
                title: 'Edit Book Details',
                message: ''
            };
        } else {
            this.closeModal();
        }
    }

    /**
     * Open borrowers modal for a book
     */
    viewBorrowers(book: Book) {
        this.selectedBook = book;
        this.isLoadingBorrowers = true;
        this.borrowers = [];

        this.modalState = {
            isOpen: true,
            type: 'borrowers',
            title: `Borrowers - ${book.title}`,
            message: ''
        };
        this.cdr.markForCheck();

        this.adminBookApiService.getBookBorrowers(book.bookId).subscribe({
            next: (borrowers: BookBorrower[]) => {
                this.borrowers = borrowers;
                this.isLoadingBorrowers = false;
                this.cdr.markForCheck();
            },
            error: (err: unknown) => {
                console.error('Error loading borrowers:', err);
                this.isLoadingBorrowers = false;
                this.cdr.markForCheck();
            }
        });
    }

    /**
     * Show a simple message modal
     */
    private showMessageModal(title: string, message: string) {
        this.modalState = {
            isOpen: true,
            type: 'message',
            title,
            message
        };
        this.cdr.markForCheck();
    }

    /**
     * Close the modal
     */
    closeModal() {
        this.modalState = {
            isOpen: false,
            type: null,
            title: '',
            message: ''
        };
        this.selectedBook = null;
        this.borrowers = [];
        this.pendingUpdateData = null;
        this.editForm.reset();
    }

    /**
     * Format date to readable string
     */
    formatDate(dateString: string): string {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }
}
