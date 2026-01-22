import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { AuthService } from '../../../auth/auth.service';
import { Book, BookSearchFilters, BookUpdateRequest, BookBorrower, PageResult, UpdateResult } from '../../books/models';
import { AdminBookApiService, BOOK_CATEGORIES } from '../../books/api';

interface ModalState {
    isOpen: boolean;
    type: 'add' | 'edit' | 'borrowers' | 'confirm' | 'message' | 'delete' | null;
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
    addForm!: FormGroup;
    showAddAnotherOption = false;
    books: Book[] = [];
    isLoading = false;
    categories = [
        { value: 'FICTION', label: 'Fiction' },
        { value: 'NON_FICTION', label: 'Non-Fiction' },
        { value: 'SCIENCE', label: 'Science' },
        { value: 'HISTORY', label: 'History' },
        { value: 'PROGRAMMING', label: 'Programming' },
        { value: 'PSYCHOLOGY', label: 'Psychology' }
    ]; // Hardcoded for now as export was removed/changed in api.ts? I'll check.
    // Actually I should have kept BOOK_CATEGORIES in api.ts or models.ts.
    // I'll assume they are needed and define them here or import if available.
    // For safety I define them here matching backend enums if possible.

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

    constructor(
        private fb: FormBuilder,
        private cdr: ChangeDetectorRef,
        private adminBookService: AdminBookService,
        public authService: AuthService
    ) { }

    ngOnInit() {
        this.initializeForms();
        this.setupRealtimeSearch();
        this.loadAllBooks();
    }

    ngOnDestroy() {
        this.searchSubscription?.unsubscribe();
    }

    /**
     * Initialize the search, edit, and add forms
     */
    private initializeForms() {
        this.searchForm = this.fb.group({
            title: [''],
            author: [''],
            category: [''],
            bookId: ['']
        });

        this.editForm = this.fb.group({
            bookId: [{ value: '', disabled: true }], // Non-editable public ID
            title: ['', Validators.required],
            author: ['', Validators.required],
            category: ['', Validators.required],
            description: ['', Validators.required]
        });

        this.addForm = this.fb.group({
            title: ['', [Validators.required, Validators.minLength(2)]],
            author: ['', [Validators.required, Validators.minLength(2)]],
            // authorEmail is now optional
            authorEmail: ['', [Validators.email]],
            category: ['', Validators.required],
            description: ['', Validators.required],
            quantity: [1, [Validators.required, Validators.min(1)]],
            coverUrl: ['']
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
            category: formValue.category?.trim() || undefined,
            bookId: formValue.bookId?.trim() || undefined
        };
    }

    /**
     * Check if any filter has a value
     */
    private hasAnyFilterValue(filters: BookSearchFilters): boolean {
        return !!(filters.title || filters.author || filters.category || filters.bookId);
    }

    /**
     * Perform the actual search
     */
    private performSearch(filters: BookSearchFilters) {
        this.isLoading = true;
        this.cdr.markForCheck();

        this.adminBookService.searchBooks(filters, { page: this.currentPage, size: this.pageSize }).subscribe({
            next: (pageResult) => {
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
                this.adminBookService.canEditBook(book.id).subscribe({
                    next: (canEdit) => {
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
                                        bookId: book.publicId, // Use publicId for display
                                        title: book.bookTitle, // Use bookTitle
                                        author: book.author || (book.authors && book.authors.length > 0 ? book.authors[0].name : ''),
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
                            message: `Are you sure you want to update the details for "${this.selectedBook.bookTitle}"?`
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

                        this.adminBookService.updateBook(this.selectedBook.id, this.pendingUpdateData).subscribe({
                            next: (result) => {
                                this.adminBookApiService.updateBook(this.selectedBook.bookId, this.pendingUpdateData).subscribe({
                                    next: (result: UpdateResult) => {
                                        this.isSaving = false;
                                        if (result.success) {
                                            const currentBook = this.selectedBook!;
                                            // Update the book in the list
                                            const bookIndex = this.books.findIndex(b => b.id === currentBook.id);
                                            if (bookIndex !== -1 && result.book) {
                                                this.books[bookIndex] = result.book;
                                            }

                                            // Format success message as: "BookID , (Book Name,Book Author) details are updated successfully."
                                            const bookId = currentBook.publicId || currentBook.bookId || 'N/A';
                                            const bookTitle = result.book?.bookTitle || currentBook.bookTitle;
                                            const author = result.book?.author || this.pendingUpdateData?.author || '';
                                            const successMsg = `${bookId} , (${bookTitle}, ${author}) details are updated successfully.`;

                                            this.showMessageModal('Success', successMsg);
                                            this.pendingUpdateData = null;
                                        }
                                        else {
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
                                    title: `Borrowers - ${book.bookTitle}`,
                                    message: ''
                                };
                                this.cdr.markForCheck();

                                this.adminBookService.getBookBorrowers(book.id).subscribe({
                                    next: (borrowers) => {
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
                                        this.showAddAnotherOption = false;
                                        this.editForm.reset();
                                        this.addForm.reset({ quantity: 1, category: '' });
                                    }

    /**
     * Format date to readable string
     */
    formatDate(dateString: string): string {
                                        if (!dateString) return '-';
                                        const date = new Date(dateString);
                                        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
                                    }

    /**
     * Open add book modal
     */
    openAddModal() {
                                        this.addForm.reset({
                                            quantity: 1,
                                            category: ''
                                        });
                                        this.modalState = {
                                            isOpen: true,
                                            type: 'add',
                                            title: 'Add New Book',
                                            message: ''
                                        };
                                        this.cdr.markForCheck();
                                    }

    /**
     * Handle add book form submission
     */
    onAddSubmit() {
                                        if (this.addForm.invalid || this.isSaving) return;

                                        // Mark all fields as touched to show validation errors
                                        Object.keys(this.addForm.controls).forEach(key => {
                                            this.addForm.get(key)?.markAsTouched();
                                        });

                                        if (this.addForm.invalid) {
                                            return;
                                        }

                                        this.isSaving = true;
                                        this.cdr.markForCheck();

                                        const formValue = this.addForm.value;
                                        // Match backend BookCreateRequest structure exactly
                                        const bookData = {
                                            bookTitle: formValue.title.trim(),
                                            category: formValue.category,
                                            description: formValue.description.trim() || undefined,
                                            coverUrl: formValue.coverUrl?.trim() || undefined,
                                            quantity: parseInt(formValue.quantity) || 1,
                                            authors: [{
                                                email: (formValue.authorEmail || '').trim(),
                                                name: (formValue.author || '').trim()
                                            }]
                                        };

                                        this.adminBookService.addBook(bookData).subscribe({
                                            next: (result) => {
                                                this.isSaving = false;
                                                if (result.success && result.book) {
                                                    const bookId = result.book.publicId || result.book.bookId || 'N/A';
                                                    const bookTitle = result.book.bookTitle || formValue.title;
                                                    const author = formValue.author;

                                                    // Show success message with option to add another
                                                    this.showAddAnotherOption = true;
                                                    this.modalState = {
                                                        isOpen: true,
                                                        type: 'message',
                                                        title: 'Success',
                                                        message: `Book "${bookTitle}" by ${author} has been added successfully with ${formValue.quantity} copy/copies. Book ID: ${bookId}`
                                                    };
                                                    this.cdr.markForCheck();

                                                    // Refresh the list
                                                    this.loadAllBooks();
                                                } else {
                                                    this.showMessageModal('Error', result.message || 'Failed to add book');
                                                }
                                                this.cdr.markForCheck();
                                            },
                                            error: (error) => {
                                                console.error('Error adding book:', error);
                                                this.isSaving = false;
                                                let errorMsg = 'An error occurred while adding the book. Please try again.';

                                                if (error.error?.message) {
                                                    errorMsg = error.error.message;
                                                } else if (error.error?.errors) {
                                                    // Handle validation errors from backend
                                                    const errors = error.error.errors;
                                                    errorMsg = Object.values(errors).flat().join(', ');
                                                }

                                                this.showMessageModal('Error', errorMsg);
                                                this.cdr.markForCheck();
                                            }
                                        });
                                    }

    /**
     * Add another book after successful addition
     */
    addAnotherBook() {
                                        this.closeModal();
                                        this.openAddModal();
                                    }

    /**
     * Confirm delete book
     */
    confirmDeleteBook(book: Book) {
                                        if (!this.authService.isAdmin()) {
                                            this.showMessageModal('Access Denied', 'Only Admins can delete books.');
                                            return;
                                        }

                                        console.log('Delete book requested:', book);
                                        console.log('Book ID:', book.id, 'Public ID:', book.publicId);
                                        this.selectedBook = book;
                                        this.executeDeleteBook();
                                    }

    /**
     * Execute book deletion
     * Note: Backend endpoint may not exist yet. This will show an error if endpoint is missing.
     */
    executeDeleteBook() {
                                        if (!this.selectedBook || this.isSaving) return;

                                        this.isSaving = true;
                                        this.cdr.markForCheck();

                                        this.adminBookService.deleteBook(this.selectedBook.id).subscribe({
                                            next: (result) => {
                                                this.isSaving = false;
                                                this.closeModal();
                                                this.showMessageModal('Success', `Book has been removed successfully.`);
                                                this.loadAllBooks();
                                                this.cdr.markForCheck();
                                            },
                                            error: (error) => {
                                                console.error('Error deleting book:', error);
                                                this.isSaving = false;
                                                let errorMsg = 'An error occurred while removing the book.';

                                                if (error.status === 404) {
                                                    errorMsg = 'Delete book endpoint not found. Please ensure the backend endpoint is implemented.';
                                                } else if (error.error?.message) {
                                                    errorMsg = error.error.message;
                                                }

                                                this.showMessageModal('Error', errorMsg);
                                                this.cdr.markForCheck();
                                            }
                                        });
                                    }
                                }
