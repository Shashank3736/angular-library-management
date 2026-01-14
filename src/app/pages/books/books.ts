import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Book, BookSearchFilters, AvailabilityStatus } from './models';
import { BookApiService, BOOK_CATEGORIES } from './api';
import { FineApiService } from '../fines/api';

interface ModalState {
  isOpen: boolean;
  title: string;
  message: string;
  type: 'unavailable' | 'borrowed' | 'borrow' | null;
}

@Component({
  selector: 'app-books',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './books.html',
  styleUrl: './books.css',
})
export class Books implements OnInit, OnDestroy {
  searchForm!: FormGroup;
  books: Book[] = [];
  isLoading = false;
  hasSearched = false;
  categories = BOOK_CATEGORIES;

  // Pagination state
  currentPage = 0;
  pageSize = 6;
  totalElements = 0;
  totalPages = 0;

  // Modal state
  modalState: ModalState = {
    isOpen: false,
    title: '',
    message: '',
    type: null
  };

  // Selected book for borrowing
  selectedBook: Book | null = null;

  // Loading state for borrow action
  isBorrowing = false;

  // Track books borrowed by the current user
  userBorrowedBookIds: Set<string> = new Set();

  // Expose enum to template
  AvailabilityStatus = AvailabilityStatus;

  private searchSubject = new Subject<BookSearchFilters>();
  private searchSubscription?: Subscription;

  constructor(private fb: FormBuilder, private cdr: ChangeDetectorRef) { }

  ngOnInit() {
    this.initializeForm();
    this.setupRealtimeSearch();
    this.loadUserBorrowedBooks();
    this.loadAllBooks();
  }

  ngOnDestroy() {
    this.searchSubscription?.unsubscribe();
  }

  /**
   * Initialize the search form
   */
  private initializeForm() {
    this.searchForm = this.fb.group({
      bookId: [''],
      title: [''],
      author: [''],
      category: ['']
    });
  }

  /**
   * Setup real-time search with debouncing
   */
  private setupRealtimeSearch() {
    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(400), // Wait 400ms after user stops typing
        distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr))
      )
      .subscribe(filters => {
        this.currentPage = 0; // Reset to first page on new search
        this.performSearch(filters);
      });
  }

  /**
   * Load the list of books borrowed by the current user
   */
  private loadUserBorrowedBooks() {
    BookApiService.getUserBorrowedBookIds().subscribe({
      next: (bookIds) => {
        this.userBorrowedBookIds = bookIds;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error loading user borrowed books:', error);
      }
    });
  }

  /**
   * Load all books initially
   */
  private loadAllBooks() {
    // Just use performSearch with empty filters
    this.performSearch({});
  }

  /**
   * Handle search form submission
   */
  onSearch() {
    const filters = this.getFiltersFromForm();
    this.searchSubject.next(filters);
  }

  /**
   * Handle form value changes for real-time search
   */
  onFormChange() {
    const filters = this.getFiltersFromForm();
    // Only trigger search if at least one field has a value
    if (this.hasAnyFilterValue(filters)) {
      this.searchSubject.next(filters);
    } else {
      // If all fields are empty, load all books (reset search)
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
    // Show limited range of pages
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
      bookId: formValue.bookId?.trim() || undefined,
      title: formValue.title?.trim() || undefined,
      author: formValue.author?.trim() || undefined,
      category: formValue.category?.trim() || undefined
    };
  }


  /**
   * Check if any filter has a value
   */
  private hasAnyFilterValue(filters: BookSearchFilters): boolean {
    return !!(filters.bookId || filters.title || filters.author || filters.category);
  }

  /**
   * Perform the actual search
   */
  private performSearch(filters: BookSearchFilters) {
    this.isLoading = true;
    this.hasSearched = true; // TODO: Logic might need refinement if loading all books considered "searching"

    // If no filters, it's conceptually "not searched" in terms of showing empty state for "Start Searching",
    // but here we are loading all books by default so we always show books.
    // The original code set hasSearched=true inside performSearch.

    // Correction: In original code, `loadAllBooks` set `isLoading`, but didn't set `hasSearched`.
    // `performSearch` set `hasSearched = true`.
    // If I use `performSearch` for initial load, `hasSearched` becomes true.
    // Let's keep `hasSearched` logic consistent with intent: user explicit search vs default load.
    // However, since `loadAllBooks` is called on init, and I'm reusing `performSearch`,
    // maybe I should check if filters are empty to decide `hasSearched`.

    if (!this.hasAnyFilterValue(filters)) {
      this.hasSearched = false;
    } else {
      this.hasSearched = true;
    }

    this.cdr.markForCheck();

    BookApiService.searchBooks(filters, { page: this.currentPage, size: this.pageSize }).subscribe({
      next: (pageResult) => {
        this.books = pageResult.content;
        this.totalElements = pageResult.totalElements;
        this.totalPages = pageResult.totalPages;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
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
    this.hasSearched = false;
    this.loadAllBooks();
  }

  /**
   * Check if a book is borrowed by the current user
   */
  isBookBorrowedByCurrentUser(bookId: string): boolean {
    return this.userBorrowedBookIds.has(bookId);
  }

  /**
   * Handle book card click to show availability details or borrow modal
   */
  onBookClick(book: Book) {
    // Check if user already borrowed this book
    if (this.isBookBorrowedByCurrentUser(book.bookId)) {
      this.showAlreadyBorrowedModal(book);
      return;
    }

    if (book.availabilityStatus === AvailabilityStatus.AVAILABLE) {
      this.showBorrowConfirmationModal(book);
    } else if (book.availabilityStatus === AvailabilityStatus.UNAVAILABLE) {
      this.showUnavailableModal();
    } else if (book.availabilityStatus === AvailabilityStatus.BORROWED) {
      this.showBorrowedModal(book);
    }
  }

  /**
   * Show modal for book already borrowed by user
   */
  private showAlreadyBorrowedModal(book: Book) {
    this.modalState = {
      isOpen: true,
      title: 'Already Borrowed',
      message: `You have already borrowed "${book.title}". Please return it before borrowing again.`,
      type: 'borrowed'
    };
    this.cdr.markForCheck();
  }

  /**
   * Show borrow confirmation modal
   */
  private showBorrowConfirmationModal(book: Book) {
    // Check if user has unpaid fines before allowing to borrow
    FineApiService.hasUnpaidFines().subscribe({
      next: (hasUnpaidFines) => {
        if (hasUnpaidFines) {
          // Show error modal with link to fines page
          this.modalState = {
            isOpen: true,
            title: 'Cannot Borrow - Unpaid Fines',
            message: 'You have unpaid fines. Please pay all fines before borrowing books. Click OK to go to the fines page.',
            type: 'unavailable'
          };
          this.cdr.markForCheck();
        } else {
          // Proceed with borrow confirmation
          this.selectedBook = book;
          this.modalState = {
            isOpen: true,
            title: 'Borrow Book',
            message: `Would you like to borrow "${book.title}" by ${book.author}?`,
            type: 'borrow'
          };
          this.cdr.markForCheck();
        }
      },
      error: (err) => {
        console.error('Error checking for unpaid fines:', err);
        // On error, allow borrowing (fail open)
        this.selectedBook = book;
        this.modalState = {
          isOpen: true,
          title: 'Borrow Book',
          message: `Would you like to borrow "${book.title}" by ${book.author}?`,
          type: 'borrow'
        };
        this.cdr.markForCheck();
      }
    });
  }

  /**
   * Confirm and execute the borrow action
   */
  confirmBorrow() {
    if (!this.selectedBook || this.isBorrowing) return;

    this.isBorrowing = true;
    this.cdr.markForCheck();

    BookApiService.borrowBook(this.selectedBook.bookId).subscribe({
      next: (result) => {
        this.isBorrowing = false;
        if (result.success) {
          // Update the local tracking set
          this.userBorrowedBookIds.add(this.selectedBook!.bookId);

          // Update the book in the list
          const bookIndex = this.books.findIndex(b => b.bookId === this.selectedBook!.bookId);
          if (bookIndex !== -1 && result.book) {
            this.books[bookIndex] = result.book;
          }

          // Show success message
          this.modalState = {
            isOpen: true,
            title: 'Success!',
            message: result.message,
            type: null
          };
        } else {
          // Show error message
          this.modalState = {
            isOpen: true,
            title: 'Cannot Borrow',
            message: result.message,
            type: 'unavailable'
          };
        }
        this.selectedBook = null;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error borrowing book:', error);
        this.isBorrowing = false;
        this.modalState = {
          isOpen: true,
          title: 'Error',
          message: 'An error occurred while borrowing the book. Please try again.',
          type: 'unavailable'
        };
        this.selectedBook = null;
        this.cdr.markForCheck();
      }
    });
  }

  /**
   * Cancel the borrow action and close modal
   */
  cancelBorrow() {
    this.selectedBook = null;
    this.closeModal();
  }

  /**
   * Show modal for unavailable book
   */
  private showUnavailableModal() {
    this.modalState = {
      isOpen: true,
      title: 'Book Unavailable',
      message: 'This book is currently unavailable. Select a different category or book.',
      type: 'unavailable'
    };
  }

  /**
   * Show modal for borrowed book
   */
  private showBorrowedModal(book: Book) {
    const daysUntilAvailable = this.calculateDaysUntilAvailable(book.borrowedUntil);
    this.modalState = {
      isOpen: true,
      title: 'Book Currently Borrowed',
      message: `This book is currently borrowed by another member and will be available after ${daysUntilAvailable} days.`,
      type: 'borrowed'
    };
  }

  /**
   * Calculate days until book is available
   */
  private calculateDaysUntilAvailable(borrowedUntil?: string): number {
    if (!borrowedUntil) return 7; // Default to 7 days

    const returnDate = new Date(borrowedUntil);
    const today = new Date();
    const diffTime = returnDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays > 0 ? diffDays : 0;
  }

  /**
   * Close the modal
   */
  closeModal() {
    this.modalState = {
      isOpen: false,
      title: '',
      message: '',
      type: null
    };
    this.selectedBook = null;
  }

  /**
   * Get the CSS class for availability badge
   */
  getAvailabilityClass(status: AvailabilityStatus): string {
    switch (status) {
      case AvailabilityStatus.AVAILABLE:
        return 'badge-available';
      case AvailabilityStatus.BORROWED:
        return 'badge-borrowed';
      case AvailabilityStatus.UNAVAILABLE:
        return 'badge-unavailable';
      default:
        return '';
    }
  }

  /**
   * Get display text for availability status
   */
  getAvailabilityText(status: AvailabilityStatus): string {
    switch (status) {
      case AvailabilityStatus.AVAILABLE:
        return 'Available';
      case AvailabilityStatus.BORROWED:
        return 'Borrowed';
      case AvailabilityStatus.UNAVAILABLE:
        return 'Unavailable';
      default:
        return '';
    }
  }
}
