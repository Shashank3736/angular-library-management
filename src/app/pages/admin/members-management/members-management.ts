import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { User, UserCreateRequest, PageRequest } from '../../books/models';
import { AdminUserService } from '../../books/api';
import { AuthService } from '../../../auth/auth.service';

interface ModalState {
    isOpen: boolean;
    type: 'add' | 'confirm' | 'message' | 'details' | null;
    title: string;
    message: string;
}

@Component({
    selector: 'app-members-management',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './members-management.html',
    styleUrl: './members-management.css',
})
export class MembersManagement implements OnInit, OnDestroy {
    searchForm!: FormGroup;
    memberForm!: FormGroup;
    members: User[] = [];
    isLoading = false;
    isSaving = false;

    // Pagination
    currentPage = 0;
    pageSize = 10;
    totalElements = 0;
    totalPages = 0;

    // Modal state
    modalState: ModalState = {
        isOpen: false,
        type: null,
        title: '',
        message: ''
    };

    selectedMember: User | null = null;
    private searchSubject = new Subject<string>();
    private searchSubscription?: Subscription;

    constructor(
        private fb: FormBuilder,
        private cdr: ChangeDetectorRef,
        private adminUserService: AdminUserService,
        public authService: AuthService
    ) { }

    ngOnInit() {
        this.initializeForms();
        this.setupSearch();
        this.loadMembers();
    }

    ngOnDestroy() {
        this.searchSubscription?.unsubscribe();
    }

    private initializeForms() {
        this.searchForm = this.fb.group({
            name: ['']
        });

        this.memberForm = this.fb.group({
            customerName: ['', Validators.required],
            email: ['', [Validators.required, Validators.email]],
            password: ['', [Validators.required, Validators.minLength(8)]],
            mobileNumber: ['', Validators.required],
            countryCode: ['+91', Validators.required],
            address: ['', Validators.required],
            dateOfBirth: ['', Validators.required],
            secretQuestion: ['What is your pet name?', Validators.required],
            secretAnswer: ['', Validators.required]
        });
    }

    private setupSearch() {
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(400),
                distinctUntilChanged()
            )
            .subscribe(name => {
                this.currentPage = 0;
                this.performSearch(name);
            });
    }

    onSearchChange() {
        this.searchSubject.next(this.searchForm.value.name);
    }

    loadMembers() {
        this.isLoading = true;
        this.cdr.markForCheck();

        const pageRequest: PageRequest = { page: this.currentPage, size: this.pageSize };

        this.adminUserService.getAllUsers(pageRequest).subscribe({
            next: (pageResult) => {
                const isUserAdmin = this.authService.isAdmin();
                this.members = pageResult.content.filter(user => {
                    if (isUserAdmin) {
                        return !user.roles.includes('ADMIN');
                    }
                    return !user.roles.includes('ADMIN') && !user.roles.includes('STAFF');
                });
                this.totalElements = pageResult.totalElements;
                this.totalPages = pageResult.totalPages;
                this.isLoading = false;
                this.cdr.markForCheck();
            },
            error: (err) => {
                console.error('Error loading members:', err);
                this.isLoading = false;
                this.cdr.markForCheck();
            }
        });
    }

    private performSearch(name: string) {
        if (!name.trim()) {
            this.loadMembers();
            return;
        }

        this.isLoading = true;
        this.cdr.markForCheck();

        const pageRequest: PageRequest = { page: this.currentPage, size: this.pageSize };
        this.adminUserService.searchUsers(name, pageRequest).subscribe({
            next: (pageResult) => {
                const isUserAdmin = this.authService.isAdmin();
                this.members = pageResult.content.filter(user => {
                    if (isUserAdmin) {
                        return !user.roles.includes('ADMIN');
                    }
                    return !user.roles.includes('ADMIN') && !user.roles.includes('STAFF');
                });
                this.totalElements = pageResult.totalElements;
                this.totalPages = pageResult.totalPages;
                this.isLoading = false;
                this.cdr.markForCheck();
            },
            error: (err) => {
                console.error('Error searching members:', err);
                this.isLoading = false;
                this.cdr.markForCheck();
            }
        });
    }

    onPageChange(page: number) {
        if (page >= 0 && page < this.totalPages) {
            this.currentPage = page;
            const searchName = this.searchForm.value.name;
            if (searchName.trim()) {
                this.performSearch(searchName);
            } else {
                this.loadMembers();
            }
        }
    }

    openAddModal() {
        this.memberForm.reset({ countryCode: '+91', secretQuestion: 'What is your pet name?' });
        this.modalState = {
            isOpen: true,
            type: 'add',
            title: 'Add New Member',
            message: ''
        };
        this.cdr.markForCheck();
    }

    onSubmit() {
        if (this.memberForm.invalid || this.isSaving) return;

        this.isSaving = true;
        this.cdr.markForCheck();

        const userData: UserCreateRequest = this.memberForm.value;
        this.adminUserService.addUser(userData).subscribe({
            next: (res) => {
                this.isSaving = false;
                this.closeModal();
                this.showMessageModal('Success', 'Member added successfully!');
                this.loadMembers();
            },
            error: (err) => {
                this.isSaving = false;
                const errMsg = err.error?.message || 'Error occurred while adding member';
                this.showMessageModal('Error', errMsg);
                this.cdr.markForCheck();
            }
        });
    }

    confirmDelete(member: User) {
        if (!this.authService.isAdmin()) {
            this.showMessageModal('Access Denied', 'Only Admins can delete users.');
            return;
        }

        console.log(member);
        this.selectedMember = member;
        this.executeAction();
    }

    executeAction() {
        if (!this.selectedMember || this.isSaving) return;

        this.isSaving = true;
        this.cdr.markForCheck();

        this.adminUserService.deleteUser(this.selectedMember.publicId).subscribe({
            next: (res) => {
                this.isSaving = false;
                this.closeModal();
                this.showMessageModal('Deleted', 'Member deleted successfully.');
                this.loadMembers();
            },
            error: (err) => {
                this.isSaving = false;
                const errMsg = err.error?.message || 'Error deleting member';
                this.showMessageModal('Error', errMsg);
                this.cdr.markForCheck();
            }
        });
    }

    toggleDefaulter(member: User) {
        const newStatus = !member.defaulter;
        this.adminUserService.toggleDefaulter(member.publicId, newStatus).subscribe({
            next: (res) => {
                member.defaulter = newStatus;
                this.cdr.markForCheck();
            },
            error: (err) => {
                console.error('Error toggling defaulter status:', err);
            }
        });
    }

    promoteToAdmin(member: User) {
        if (!this.authService.isAdmin()) {
            this.showMessageModal('Access Denied', 'Only Admins can change user roles.');
            return;
        }

        const isAdmin = member.roles.includes('ADMIN');
        const newRole = isAdmin ? 'USER' : 'ADMIN';

        this.adminUserService.updateUserRole(member.publicId, newRole).subscribe({
            next: (res) => {
                if (isAdmin) {
                    member.roles = member.roles.filter(r => r !== 'ADMIN');
                } else {
                    member.roles.push('ADMIN');
                }
                this.cdr.markForCheck();
            },
            error: (err) => {
                console.error('Error updating role:', err);
            }
        });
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

    closeModal() {
        this.modalState.isOpen = false;
        this.modalState.type = null;
        this.selectedMember = null;
        this.cdr.markForCheck();
    }

    getPages(): number[] {
        const pages: number[] = [];
        for (let i = 0; i < this.totalPages; i++) pages.push(i);
        return pages;
    }
}
