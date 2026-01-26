import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Complaint, COMPLAINT_CATEGORIES, CONTACT_PREFERENCES, CreateComplaintRequest, UpdateComplaintRequest, ComplaintCategory, ContactPreference, ComplaintStatus, CATEGORY_DISPLAY_NAMES, STATUS_DISPLAY_NAMES } from './models';
import { ComplaintsApiService } from './api';

@Component({
  selector: 'app-complaints',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './complaints.html',
  styleUrl: './complaints.css',
})
export class Complaints implements OnInit {
  complaints: Complaint[] = [];
  complaintForm!: FormGroup;
  isLoading = false;
  isSubmitting = false;
  showForm = false;
  isEditing = false;
  editingId: string | null = null;
  successMessage: string | null = null;
  errorMessage: string | null = null;

  categories = COMPLAINT_CATEGORIES;
  contactPreferences = CONTACT_PREFERENCES;

  constructor(
    private fb: FormBuilder,
    private complaintsApi: ComplaintsApiService
  ) { }

  ngOnInit() {
    this.initForm();
    this.loadComplaints();
  }

  private initForm() {
    this.complaintForm = this.fb.group({
      category: ['', Validators.required],
      subject: ['', [
        Validators.required,
        Validators.minLength(10),
        Validators.maxLength(100)
      ]],
      description: ['', [
        Validators.required,
        Validators.minLength(20),
        Validators.maxLength(500)
      ]]
    });
  }

  loadComplaints() {
    this.isLoading = true;
    this.errorMessage = null;
    console.log('Component: loadComplaints started');
    this.complaintsApi.getComplaints().subscribe({
      next: (data: Complaint[]) => {
        console.log('Component: Complaints loaded', data);
        this.complaints = data;
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Error loading complaints', err);
        this.errorMessage = this.getErrorMessage(err);
        this.isLoading = false;
      },
      complete: () => {
        console.log('Component: Subscription completed');
      }
    });
  }

  openForm() {
    this.showForm = true;
    this.isEditing = false;
    this.editingId = null;
    this.errorMessage = null;
    this.complaintForm.reset({
      category: '',
      subject: '',
      description: ''
    });
  }

  editComplaint(complaint: Complaint) {
    if (complaint.status !== 'OPEN') {
      this.errorMessage = 'Only Open complaints can be edited.';
      return;
    }

    this.showForm = true;
    this.isEditing = true;
    this.editingId = complaint.complaintId;
    this.errorMessage = null;
    this.complaintForm.patchValue({
      category: complaint.category,
      subject: complaint.subject,
      description: complaint.description
    });
  }

  closeForm() {
    this.showForm = false;
    this.isEditing = false;
    this.editingId = null;
    this.errorMessage = null;
    this.complaintForm.reset();
  }

  onReset() {
    this.errorMessage = null;
    this.complaintForm.reset({
      category: '',
      subject: '',
      description: ''
    });
  }

  onSubmit() {
    if (this.complaintForm.invalid) {
      this.complaintForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = null;
    const formValue = this.complaintForm.value;

    if (this.isEditing && this.editingId) {
      const updateRequest: UpdateComplaintRequest = {
        category: formValue.category as ComplaintCategory,
        subject: formValue.subject,
        description: formValue.description
      };

      this.complaintsApi.updateComplaint(this.editingId, updateRequest).subscribe({
        next: (updatedComplaint: Complaint) => {
          this.isSubmitting = false;
          this.successMessage = `Complaint #${updatedComplaint.complaintId} updated successfully.`;
          this.loadComplaints();
          this.closeForm();
        },
        error: (err: any) => {
          console.error('Error updating complaint', err);
          this.errorMessage = this.getErrorMessage(err);
          this.isSubmitting = false;
        }
      });
    } else {
      const createRequest: CreateComplaintRequest = {
        category: formValue.category as ComplaintCategory,
        subject: formValue.subject,
        description: formValue.description
      };

      this.complaintsApi.createComplaint(createRequest).subscribe({
        next: (newComplaint: Complaint) => {
          this.isSubmitting = false;
          this.successMessage = `Complaint Registered Successfully! Complaint ID: ${newComplaint.complaintId}`;
          this.loadComplaints();
          this.closeForm();
        },
        error: (err: any) => {
          console.error('Error creating complaint', err);
          this.errorMessage = this.getErrorMessage(err);
          this.isSubmitting = false;
        }
      });
    }
  }

  closeSuccessModal() {
    this.successMessage = null;
  }

  closeErrorModal() {
    this.errorMessage = null;
  }

  /**
   * Get display name for category
   */
  getCategoryDisplayName(category: ComplaintCategory): string {
    return CATEGORY_DISPLAY_NAMES[category] || category;
  }

  /**
   * Get display name for status
   */
  getStatusDisplayName(status: ComplaintStatus): string {
    return STATUS_DISPLAY_NAMES[status] || status;
  }

  /**
   * Extract user-friendly error message from error object
   */
  private getErrorMessage(error: any): string {
    if (error.error?.message) {
      return error.error.message;
    }
    if (error.message) {
      return error.message;
    }
    if (error.status === 401) {
      return 'You are not authorized. Please log in again.';
    }
    if (error.status === 403) {
      return 'You do not have permission to perform this action.';
    }
    if (error.status === 404) {
      return 'The requested resource was not found.';
    }
    if (error.status === 500) {
      return 'Server error. Please try again later.';
    }
    if (error.status === 0) {
      return 'Unable to connect to the server. Please check your internet connection.';
    }
    return 'An unexpected error occurred. Please try again.';
  }
}
