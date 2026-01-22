import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BookDonation, PageRequest } from '../../books/models';
import { AdminDonationService } from '../../books/api';

interface ModalState {
    isOpen: boolean;
    type: 'approve' | 'reject' | 'message' | 'details' | null;
    title: string;
    message: string;
}

@Component({
    selector: 'app-donations',
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './donations.html',
    styleUrl: './donations.css',
})
export class Donations implements OnInit {
    approvalForm!: FormGroup;
    rejectForm!: FormGroup;
    searchForm!: FormGroup;
    pendingDonations: BookDonation[] = [];
    filteredPendingDonations: BookDonation[] = [];
    donationHistory: BookDonation[] = [];
    filteredDonationHistory: BookDonation[] = [];
    activeTab: 'pending' | 'history' = 'pending';
    isLoading = false;
    isSaving = false;

    // Pagination for history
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

    selectedDonation: BookDonation | null = null;

    constructor(
        private fb: FormBuilder,
        private cdr: ChangeDetectorRef,
        private adminDonationService: AdminDonationService
    ) { }

    ngOnInit() {
        this.initializeForms();
        this.loadPendingDonations();
    }

    private initializeForms() {
        this.approvalForm = this.fb.group({
            quantityApproved: [0, [Validators.required, Validators.min(0)]],
            adminNotes: ['', Validators.required]
        });

        this.rejectForm = this.fb.group({
            adminNotes: ['', Validators.required]
        });

        this.searchForm = this.fb.group({
            searchTerm: [''],
            status: [''],
            startDate: [''],
            endDate: ['']
        });
    }

    setTab(tab: 'pending' | 'history') {
        this.activeTab = tab;
        if (tab === 'pending') {
            this.loadPendingDonations();
        } else {
            this.loadDonationHistory();
        }
    }

    loadPendingDonations() {
        this.isLoading = true;
        this.cdr.markForCheck();

        this.adminDonationService.getPendingDonations().subscribe({
            next: (data) => {
                this.pendingDonations = data;
                this.applyFilters();
                this.isLoading = false;
                this.cdr.markForCheck();
            },
            error: (err) => {
                console.error('Error loading donations:', err);
                this.isLoading = false;
                this.cdr.markForCheck();
            }
        });
    }

    loadDonationHistory() {
        this.isLoading = true;
        this.cdr.markForCheck();

        const pageRequest: PageRequest = { page: this.currentPage, size: this.pageSize };
        this.adminDonationService.getAllDonations(pageRequest).subscribe({
            next: (pageResult) => {
                this.donationHistory = pageResult.content;
                this.applyFilters();
                this.totalElements = this.filteredDonationHistory.length;
                this.totalPages = Math.ceil(this.filteredDonationHistory.length / this.pageSize);
                this.isLoading = false;
                this.cdr.markForCheck();
            },
            error: (err) => {
                console.error('Error loading history:', err);
                this.isLoading = false;
                this.cdr.markForCheck();
            }
        });
    }

    onPageChange(page: number) {
        if (page >= 0 && page < this.totalPages) {
            this.currentPage = page;
            this.loadDonationHistory();
        }
    }

    openApproveModal(donation: BookDonation) {
        this.selectedDonation = donation;
        this.approvalForm.patchValue({
            quantityApproved: donation.quantityOffered,
            adminNotes: 'Thank you for your generous donation!'
        });
        this.modalState = {
            isOpen: true,
            type: 'approve',
            title: 'Approve Donation',
            message: ''
        };
        this.cdr.markForCheck();
    }

    openRejectModal(donation: BookDonation) {
        this.selectedDonation = donation;
        this.rejectForm.reset();
        this.modalState = {
            isOpen: true,
            type: 'reject',
            title: 'Reject Donation',
            message: ''
        };
        this.cdr.markForCheck();
    }

    onApproveSubmit() {
        if (this.approvalForm.invalid || !this.selectedDonation || this.isSaving) return;

        this.isSaving = true;
        this.cdr.markForCheck();

        this.adminDonationService.approveDonation(this.selectedDonation.id, this.approvalForm.value).subscribe({
            next: (res) => {
                this.isSaving = false;
                this.closeModal();
                this.showMessageModal('Success', 'Donation approved and books added to library.');
                this.loadPendingDonations();
            },
            error: (err) => {
                this.isSaving = false;
                this.showMessageModal('Error', err.error?.message || 'Error processing approval');
            }
        });
    }

    onRejectSubmit() {
        if (this.rejectForm.invalid || !this.selectedDonation || this.isSaving) return;

        this.isSaving = true;
        this.cdr.markForCheck();

        const notes = this.rejectForm.value.adminNotes;
        this.adminDonationService.rejectDonation(this.selectedDonation.id, notes).subscribe({
            next: (res) => {
                this.isSaving = false;
                this.closeModal();
                this.showMessageModal('Rejected', 'Donation request has been rejected.');
                this.loadPendingDonations();
            },
            error: (err) => {
                this.isSaving = false;
                this.showMessageModal('Error', err.error?.message || 'Error processing rejection');
            }
        });
    }

    viewDetails(donation: BookDonation) {
        this.selectedDonation = donation;
        this.modalState = {
            isOpen: true,
            type: 'details',
            title: 'Donation Details',
            message: ''
        };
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

    closeModal() {
        this.modalState.isOpen = false;
        this.modalState.type = null;
        this.selectedDonation = null;
        this.cdr.markForCheck();
    }

    formatDate(dateString: string): string {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString();
    }

    getPages(): number[] {
        const pages: number[] = [];
        for (let i = 0; i < this.totalPages; i++) pages.push(i);
        return pages;
    }

    getPaginatedDonationHistory(): BookDonation[] {
        const startIndex = this.currentPage * this.pageSize;
        const endIndex = startIndex + this.pageSize;
        return this.filteredDonationHistory.slice(startIndex, endIndex);
    }

    onSearchChange() {
        this.applyFilters();
    }

    applyFilters() {
        const filters = this.searchForm.value;
        const searchTerm = (filters.searchTerm || '').toLowerCase();

        if (this.activeTab === 'pending') {
            this.filteredPendingDonations = this.pendingDonations.filter(d => {
                const matchesSearch = !searchTerm ||
                    d.bookTitle.toLowerCase().includes(searchTerm) ||
                    d.author.toLowerCase().includes(searchTerm) ||
                    (d.user?.customerName?.toLowerCase() || '').includes(searchTerm);

                const matchesDate = (!filters.startDate || new Date(d.createdAt) >= new Date(filters.startDate)) &&
                    (!filters.endDate || new Date(d.createdAt) <= new Date(filters.endDate));

                return matchesSearch && matchesDate;
            });
        } else {
            this.filteredDonationHistory = this.donationHistory.filter(d => {
                const matchesSearch = !searchTerm ||
                    d.bookTitle.toLowerCase().includes(searchTerm) ||
                    d.author.toLowerCase().includes(searchTerm) ||
                    (d.user?.customerName?.toLowerCase() || '').includes(searchTerm);

                const matchesStatus = !filters.status || d.status === filters.status;

                const matchesDate = (!filters.startDate || new Date(d.createdAt) >= new Date(filters.startDate)) &&
                    (!filters.endDate || new Date(d.createdAt) <= new Date(filters.endDate));

                return matchesSearch && matchesStatus && matchesDate;
            });
        }
    }

    clearFilters() {
        this.searchForm.reset();
        this.applyFilters();
    }

    exportDonations() {
        const dataToExport = this.activeTab === 'pending' ? this.filteredPendingDonations : this.filteredDonationHistory;
        const csv = this.convertToCSV(dataToExport);
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `donations_${this.activeTab}_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
    }

    private convertToCSV(donations: BookDonation[]): string {
        const headers = ['Date', 'Donor', 'Book Title', 'Author', 'Quantity Offered', 'Quantity Approved', 'Status'];
        const rows = donations.map(d => [
            this.formatDate(d.createdAt),
            d.user.customerName,
            d.bookTitle,
            d.author,
            d.quantityOffered.toString(),
            (d.quantityApproved || 0).toString(),
            d.status
        ]);

        return [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');
    }
}
