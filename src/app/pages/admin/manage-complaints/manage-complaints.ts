import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Complaint, ComplaintStatus, PageRequest, ComplaintActionRequest } from '../../books/models';
import { AdminComplaintService, ComplaintFilters, AdminUserService } from '../../books/api';
import { AuthService } from '../../../auth/auth.service';
import { User } from '../../books/models';

interface ModalState {
    isOpen: boolean;
    type: 'resolve' | 'reject' | 'details' | 'message' | null;
    title: string;
    message: string;
}

@Component({
    selector: 'app-manage-complaints',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './manage-complaints.html',
    styleUrl: './manage-complaints.css',
})
export class ManageComplaints implements OnInit {
    actionForm!: FormGroup;
    searchForm!: FormGroup;
    complaints: Complaint[] = [];
    activeTab: 'all' | 'escalated' = 'all';
    isLoading = false;
    isSaving = false;
    staffMembers: User[] = [];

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

    selectedComplaint: Complaint | null = null;

    // Role checks
    isAdmin = false;
    isStaff = false;

    constructor(
        private fb: FormBuilder,
        private cdr: ChangeDetectorRef,
        private adminComplaintService: AdminComplaintService,
        private adminUserService: AdminUserService,
        public authService: AuthService
    ) { }

    ngOnInit() {
        this.isAdmin = this.authService.isAdmin();
        this.isStaff = this.authService.isStaff();

        this.actionForm = this.fb.group({
            response: ['', [Validators.required, Validators.minLength(10)]]
        });
        this.searchForm = this.fb.group({
            searchTerm: [''],
            category: [''],
            status: [''],
            startDate: [''],
            endDate: ['']
        });
        this.loadComplaints();
        this.loadStaffMembers();
    }

    loadStaffMembers() {
        if (!this.isAdmin) return;

        // Fetch all users and filter separately or search if API supports role filtering
        // Using getAllUsers with large size then filtering client side for now as per plan
        const pageRequest: PageRequest = { page: 0, size: 1000, sort: 'customerName', direction: 'asc' };
        this.adminUserService.getAllUsers(pageRequest).subscribe({
            next: (data) => {
                // Filter users with 'staff' role
                this.staffMembers = data.content.filter(u =>
                    u.roles.some(r => r.toLowerCase() === 'staff')
                );
            },
            error: (err) => console.error('Error loading staff', err)
        });
    }

    onAssignStaff(complaint: Complaint, event: Event) {
        const select = event.target as HTMLSelectElement;
        const newStaffId = select.value;

        if (!newStaffId || !complaint.complaintId) return;

        this.adminComplaintService.assignComplaint(complaint.complaintId, newStaffId).subscribe({
            next: () => {
                this.showMessageModal('Success', 'Complaint re-assigned successfully.');
                this.loadComplaints(); // Reload to refresh state
            },
            error: (err) => {
                this.showMessageModal('Error', err.error?.message || 'Failed to re-assign complaint.');
                // Revert selection if needed (could reload complaints)
                this.loadComplaints();
            }
        });
    }

    setTab(tab: 'all' | 'escalated') {
        this.activeTab = tab;
        this.currentPage = 0;
        this.loadComplaints();
    }

    loadComplaints() {
        this.isLoading = true;
        this.cdr.markForCheck();

        const pageRequest: PageRequest = {
            page: this.currentPage,
            size: this.pageSize,
            sort: 'createdAt',
            direction: 'desc'
        };

        const filters: ComplaintFilters = this.searchForm.value;
        let obs;

        if (this.isAdmin) {
            obs = this.activeTab === 'all'
                ? this.adminComplaintService.getAllComplaints(filters, pageRequest)
                : this.adminComplaintService.getEscalatedComplaints(filters, pageRequest);
        } else {
            // Staff view: only assigned complaints
            // Note: Staff currently doesn't support filters in the backend API we saw earlier
            // unless we update StaffComplaintController too. 
            // For now, let's call getAssignedComplaints.
            obs = this.adminComplaintService.getAssignedComplaints(pageRequest);
        }

        obs.subscribe({
            next: (pageResult) => {
                this.complaints = pageResult.content;
                this.totalElements = pageResult.totalElements;
                this.totalPages = pageResult.totalPages;
                this.isLoading = false;
                this.cdr.markForCheck();
            },
            error: (err) => {
                console.error('Error loading complaints:', err);
                this.isLoading = false;
                this.cdr.markForCheck();
            }
        });
    }

    onPageChange(page: number) {
        if (page >= 0 && page < this.totalPages) {
            this.currentPage = page;
            this.loadComplaints();
        }
    }

    openResolveModal(complaint: Complaint) {
        this.selectedComplaint = complaint;
        this.actionForm.reset();
        this.modalState = {
            isOpen: true,
            type: 'resolve',
            title: 'Resolve Complaint',
            message: `Provide resolution for complaint ${complaint.complaintId}`
        };
        this.cdr.markForCheck();
    }

    openRejectModal(complaint: Complaint) {
        this.selectedComplaint = complaint;
        this.actionForm.reset();
        this.modalState = {
            isOpen: true,
            type: 'reject',
            title: 'Reject Complaint',
            message: `Provide reason for rejecting complaint ${complaint.complaintId}`
        };
        this.cdr.markForCheck();
    }

    onSubmitAction() {
        if (this.actionForm.invalid || !this.selectedComplaint || this.isSaving) return;

        this.isSaving = true;
        this.cdr.markForCheck();

        const action: ComplaintActionRequest = {
            response: this.actionForm.value.response
        };

        let obs;
        if (this.isStaff) {
            obs = this.modalState.type === 'resolve'
                ? this.adminComplaintService.resolveComplaintStaff(this.selectedComplaint.complaintId, action)
                : this.adminComplaintService.rejectComplaintStaff(this.selectedComplaint.complaintId, action);
        } else {
            obs = this.modalState.type === 'resolve'
                ? this.adminComplaintService.resolveComplaint(this.selectedComplaint.complaintId, action)
                : this.adminComplaintService.rejectComplaint(this.selectedComplaint.complaintId, action);
        }

        obs.subscribe({
            next: (res) => {
                this.isSaving = false;
                this.closeModal();
                this.showMessageModal('Success', 'Action processed successfully.');
                this.loadComplaints();
            },
            error: (err) => {
                this.isSaving = false;
                this.showMessageModal('Error', err.error?.message || 'Error processing action');
            }
        });
    }

    viewDetails(complaint: Complaint) {
        this.selectedComplaint = complaint;
        this.modalState = {
            isOpen: true,
            type: 'details',
            title: 'Complaint Details',
            message: ''
        };
        this.cdr.markForCheck();
    }

    getStatusClass(status: string): string {
        switch (status) {
            case 'PENDING': return 'status-pending';
            case 'ASSIGNED':
            case 'IN_PROGRESS': return 'status-progress';
            case 'RESOLVED': return 'status-resolved';
            case 'REJECTED':
            case 'REJECTED_FIRST': return 'status-rejected';
            case 'ESCALATED_TO_ADMIN': return 'status-escalated';
            default: return '';
        }
    }

    formatDate(dateString: string): string {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleString();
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
        this.selectedComplaint = null;
        this.cdr.markForCheck();
    }

    onSearchChange() {
        this.currentPage = 0;
        this.loadComplaints();
    }

    clearFilters() {
        this.searchForm.reset({
            searchTerm: '',
            category: '',
            status: '',
            startDate: '',
            endDate: ''
        });
        this.currentPage = 0;
        this.loadComplaints();
    }

    getPages(): number[] {
        const pages: number[] = [];
        for (let i = 0; i < this.totalPages; i++) pages.push(i);
        return pages;
    }
}
