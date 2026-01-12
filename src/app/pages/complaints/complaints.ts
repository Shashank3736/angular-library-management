import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Complaint, COMPLAINT_CATEGORIES, CONTACT_PREFERENCES, CreateComplaintRequest, UpdateComplaintRequest, ComplaintCategory, ContactPreference } from './models';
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

  categories = COMPLAINT_CATEGORIES;
  contactPreferences = CONTACT_PREFERENCES;

  constructor(private fb: FormBuilder) { }

  ngOnInit() {
    this.initForm();
    this.loadComplaints();
  }

  private initForm() {
    this.complaintForm = this.fb.group({
      category: ['', Validators.required],
      membershipId: ['', [
        Validators.required,
        Validators.minLength(6),
        Validators.maxLength(12),
        Validators.pattern('^[a-zA-Z0-9]*$')
      ]],
      title: ['', [
        Validators.required,
        Validators.minLength(10),
        Validators.maxLength(100)
      ]],
      description: ['', [
        Validators.required,
        Validators.minLength(20),
        Validators.maxLength(500)
      ]],
      contactPreference: ['', Validators.required]
    });
  }

  loadComplaints() {
    this.isLoading = true;
    console.log('Component: loadComplaints started');
    ComplaintsApiService.getComplaints().subscribe({
      next: (data) => {
        console.log('Component: Complaints loaded', data);
        this.complaints = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading complaints', err);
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
    this.complaintForm.reset({
      category: '',
      membershipId: '',
      title: '',
      description: '',
      contactPreference: ''
    });
  }

  editComplaint(complaint: Complaint) {
    if (complaint.status !== 'Open') return;

    this.showForm = true;
    this.isEditing = true;
    this.editingId = complaint.id;
    this.complaintForm.patchValue({
      category: complaint.category,
      membershipId: complaint.membershipId,
      title: complaint.title,
      description: complaint.description,
      contactPreference: complaint.contactPreference
    });
  }

  closeForm() {
    this.showForm = false;
    this.isEditing = false;
    this.editingId = null;
    this.complaintForm.reset();
  }

  onReset() {
    this.complaintForm.reset({
      category: '',
      membershipId: '',
      title: '',
      description: '',
      contactPreference: ''
    });
  }

  onSubmit() {
    if (this.complaintForm.invalid) {
      this.complaintForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const formValue = this.complaintForm.value;

    if (this.isEditing && this.editingId) {
      const updateRequest: UpdateComplaintRequest = {
        category: formValue.category as ComplaintCategory,
        membershipId: formValue.membershipId,
        title: formValue.title,
        description: formValue.description,
        contactPreference: formValue.contactPreference as ContactPreference
      };

      ComplaintsApiService.updateComplaint(this.editingId, updateRequest).subscribe({
        next: (updatedComplaint) => {
          this.isSubmitting = false;
          this.successMessage = `Complaint #${updatedComplaint.id} updated successfully.`;
          this.loadComplaints();
          this.closeForm();
        },
        error: (err) => {
          console.error('Error updating complaint', err);
          this.isSubmitting = false;
        }
      });
    } else {
      const createRequest: CreateComplaintRequest = {
        category: formValue.category as ComplaintCategory,
        membershipId: formValue.membershipId,
        title: formValue.title,
        description: formValue.description,
        contactPreference: formValue.contactPreference as ContactPreference
      };

      ComplaintsApiService.createComplaint(createRequest).subscribe({
        next: (newComplaint) => {
          this.isSubmitting = false;
          this.successMessage = `Complaint Registered Successfully! Complaint ID: ${newComplaint.id}`;
          this.loadComplaints();
          this.closeForm();
        },
        error: (err) => {
          console.error('Error creating complaint', err);
          this.isSubmitting = false;
        }
      });
    }
  }

  closeSuccessModal() {
    this.successMessage = null;
  }
}
