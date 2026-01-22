import { Component, OnInit, OnDestroy, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { AuthorApiService, Author, PageResult } from './author-api.service';

interface ModalState {
    isOpen: boolean;
    type: 'add' | 'edit' | 'delete' | 'message' | null;
    title: string;
    message: string;
}

@Component({
    selector: 'app-author-management',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './author-management.html',
    styleUrls: ['./author-management.css'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuthorManagement implements OnInit, OnDestroy {
    searchForm!: FormGroup;
    addForm!: FormGroup;
    editForm!: FormGroup;

    authors: Author[] = [];
    selectedAuthor: Author | null = null;
    isLoading = false;
    isSaving = false;

    // Pagination
    currentPage = 0;
    pageSize = 10;
    totalElements = 0;
    totalPages = 0;

    // Modal state
    modalState: ModalState = { isOpen: false, type: null, title: '', message: '' };

    private searchSubject = new Subject<string>();
    private searchSubscription?: Subscription;

    constructor(
        private fb: FormBuilder,
        private cdr: ChangeDetectorRef,
        private authorService: AuthorApiService
    ) { }

    ngOnInit() {
        this.initializeForms();
        this.setupRealtimeSearch();
        this.loadAllAuthors();
    }

    ngOnDestroy() {
        this.searchSubscription?.unsubscribe();
    }

    private initializeForms() {
        this.searchForm = this.fb.group({
            name: [''],
            email: ['']
        });
        // Live validation for search form
        this.searchForm.valueChanges.subscribe(() => this.searchForm.markAllAsTouched());

        this.addForm = this.fb.group({
            name: ['', [Validators.required, Validators.minLength(2)]],
            email: ['', [Validators.email]] // optional email
        });
        // Live validation for add form
        this.addForm.valueChanges.subscribe(() => this.addForm.markAllAsTouched());

        this.editForm = this.fb.group({
            id: [{ value: '', disabled: true }],
            name: ['', [Validators.required, Validators.minLength(2)]],
            email: ['', [Validators.email]]
        });
        // Live validation for edit form
        this.editForm.valueChanges.subscribe(() => this.editForm.markAllAsTouched());
    }

    private setupRealtimeSearch() {
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(400),
                distinctUntilChanged()
            )
            .subscribe(searchTerm => {
                this.currentPage = 0;
                this.performSearch(searchTerm);
            });
    }

    private loadAllAuthors() {
        this.isLoading = true;
        this.cdr.markForCheck();

        this.authorService.getAllAuthors({ page: this.currentPage, size: this.pageSize }).subscribe({
            next: (pageResult: PageResult<Author>) => {
                this.authors = pageResult.content;
                this.totalElements = pageResult.totalElements;
                this.totalPages = pageResult.totalPages;
                this.isLoading = false;
                this.cdr.markForCheck();
            },
            error: (error: any) => {
                console.error('Error loading authors:', error);
                this.isLoading = false;
                this.cdr.markForCheck();
            }
        });
    }

    private performSearch(searchTerm: string) {
        this.isLoading = true;
        this.cdr.markForCheck();

        if (!searchTerm.trim()) {
            this.loadAllAuthors();
            return;
        }

        this.authorService.searchAuthors(searchTerm, { page: this.currentPage, size: this.pageSize }).subscribe({
            next: (pageResult: PageResult<Author>) => {
                this.authors = pageResult.content;
                this.totalElements = pageResult.totalElements;
                this.totalPages = pageResult.totalPages;
                this.isLoading = false;
                this.cdr.markForCheck();
            },
            error: (error: any) => {
                console.error('Error searching authors:', error);
                this.isLoading = false;
                this.cdr.markForCheck();
            }
        });
    }

    onSearchChange() {
        const searchTerm = this.searchForm.get('name')?.value || '';
        this.searchSubject.next(searchTerm);
    }

    clearFilters() {
        this.searchForm.reset();
        this.currentPage = 0;
        this.loadAllAuthors();
    }

    onPageChange(page: number) {
        if (page >= 0 && page < this.totalPages && page !== this.currentPage) {
            this.currentPage = page;
            const searchTerm = this.searchForm.get('name')?.value || '';
            if (searchTerm.trim()) {
                this.performSearch(searchTerm);
            } else {
                this.loadAllAuthors();
            }
        }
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

    // Modal methods
    openAddModal() {
        this.addForm.reset();
        this.modalState = {
            isOpen: true,
            type: 'add',
            title: 'Add New Author',
            message: ''
        };
        this.cdr.markForCheck();
    }

    openEditModal(author: Author) {
        this.selectedAuthor = author;
        this.editForm.patchValue({
            id: author.id,
            name: author.name,
            email: author.email
        });
        this.modalState = {
            isOpen: true,
            type: 'edit',
            title: 'Edit Author',
            message: ''
        };
        this.cdr.markForCheck();
    }

    confirmDeleteAuthor(author: Author) {
        this.selectedAuthor = author;
        // this.modalState = {
        //     isOpen: true,
        //     type: 'delete',
        //     title: 'Remove Author',
        //     message: `Are you sure you want to remove "${author.name}"? This action cannot be undone.`
        // };
        // this.cdr.markForCheck();
        this.executeDeleteAuthor();
    }

    closeModal() {
        this.modalState = { isOpen: false, type: null, title: '', message: '' };
        this.selectedAuthor = null;
        this.cdr.markForCheck();
    }

    showMessageModal(title: string, message: string) {
        this.modalState = {
            isOpen: true,
            type: 'message',
            title,
            message
        };
        this.cdr.markForCheck();
    }

    // CRUD operations
    onAddSubmit() {
        if (this.addForm.invalid || this.isSaving) return;

        this.isSaving = true;
        this.cdr.markForCheck();

        const authorData = this.addForm.value;

        this.authorService.addAuthor(authorData).subscribe({
            next: (result: Author) => {
                this.isSaving = false;
                this.closeModal();
                this.showMessageModal('Success', `Author "${result.name}" has been added successfully.`);
                this.loadAllAuthors();
                this.cdr.markForCheck();
            },
            error: (error: any) => {
                console.error('Error adding author:', error);
                this.isSaving = false;
                let errorMsg = 'An error occurred while adding the author.';
                if (error.error?.message) {
                    errorMsg = error.error.message;
                }
                this.showMessageModal('Error', errorMsg);
                this.cdr.markForCheck();
            }
        });
    }

    onEditSubmit() {
        if (this.editForm.invalid || !this.selectedAuthor || this.isSaving) return;

        this.isSaving = true;
        this.cdr.markForCheck();

        const updateData = {
            name: this.editForm.get('name')?.value,
            email: this.editForm.get('email')?.value
        };

        this.authorService.updateAuthor(this.selectedAuthor.id, updateData).subscribe({
            next: (result: Author) => {
                this.isSaving = false;
                this.closeModal();
                this.showMessageModal('Success', `Author "${result.name}" has been updated successfully.`);
                this.loadAllAuthors();
                this.cdr.markForCheck();
            },
            error: (error: any) => {
                console.error('Error updating author:', error);
                this.isSaving = false;
                let errorMsg = 'An error occurred while updating the author.';
                if (error.error?.message) {
                    errorMsg = error.error.message;
                }
                this.showMessageModal('Error', errorMsg);
                this.cdr.markForCheck();
            }
        });
    }

    executeDeleteAuthor() {
        if (!this.selectedAuthor || this.isSaving) return;

        this.isSaving = true;
        this.cdr.markForCheck();

        this.authorService.deleteAuthor(this.selectedAuthor.id).subscribe({
            next: () => {
                this.isSaving = false;
                this.closeModal();
                this.showMessageModal('Success', `Author has been removed successfully.`);
                this.loadAllAuthors();
                this.cdr.markForCheck();
            },
            error: (error: any) => {
                console.error('Error deleting author:', error);
                this.isSaving = false;
                let errorMsg = 'An error occurred while removing the author.';
                if (error.error?.message) {
                    errorMsg = error.error.message;
                }
                this.showMessageModal('Error', errorMsg);
                this.cdr.markForCheck();
            }
        });
    }
}
