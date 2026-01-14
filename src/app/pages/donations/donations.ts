import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Donation, BOOK_CONDITIONS, CreateDonationRequest } from './models';
import { DonationsApiService } from './api';

@Component({
  selector: 'app-donations',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './donations.html',
  styleUrl: './donations.css',
})
export class DonationsComponent implements OnInit {
  donations: Donation[] = [];
  donationForm!: FormGroup;
  isLoading = false;
  isSubmitting = false;
  showForm = false;
  successMessage: string | null = null;
  selectedFile: File | null = null;
  fileError: string | null = null;

  conditions = BOOK_CONDITIONS;

  constructor(private fb: FormBuilder) { }

  ngOnInit() {
    this.initForm();
    this.loadDonations();
  }

  private initForm() {
    this.donationForm = this.fb.group({
      bookTitle: ['', Validators.required],
      author: ['', Validators.required],
      condition: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      photo: [null]
    });
  }

  loadDonations() {
    this.isLoading = true;
    DonationsApiService.getDonations().subscribe({
      next: (data) => {
        this.donations = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading donations', err);
        this.isLoading = false;
      }
    });
  }

  openForm() {
    this.showForm = true;
    this.selectedFile = null;
    this.fileError = null;
    this.donationForm.reset({
      bookTitle: '',
      author: '',
      condition: '',
      quantity: 1,
      photo: null
    });
  }

  closeForm() {
    this.showForm = false;
    this.selectedFile = null;
    this.fileError = null;
    this.donationForm.reset();
  }

  onReset() {
    this.selectedFile = null;
    this.fileError = null;
    this.donationForm.reset({
      bookTitle: '',
      author: '',
      condition: '',
      quantity: 1,
      photo: null
    });
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
        if (file.type.match(/image\/*/) == null) {
            this.fileError = "Only images are supported.";
            this.selectedFile = null;
            return;
        }
        this.fileError = null;
        this.selectedFile = file;
    }
  }

  onSubmit() {
    if (this.donationForm.invalid) {
      this.donationForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const formValue = this.donationForm.value;

    if (this.selectedFile) {
        const reader = new FileReader();
        reader.readAsDataURL(this.selectedFile);
        reader.onload = () => {
            this.submitDonation(formValue, reader.result as string);
        };
        reader.onerror = (error) => {
            console.error('Error reading file:', error);
            this.isSubmitting = false;
            this.fileError = "Failed to process image.";
        };
    } else {
        this.submitDonation(formValue);
    }
  }

  private submitDonation(formValue: any, photoUrl?: string) {
    const createRequest: CreateDonationRequest = {
        bookTitle: formValue.bookTitle,
        author: formValue.author,
        condition: formValue.condition,
        quantity: formValue.quantity,
        photoUrl: photoUrl
    };

    DonationsApiService.createDonation(createRequest).subscribe({
      next: (newDonation) => {
        this.isSubmitting = false;
        this.successMessage = `Donation submitted successfully! Reference ID: ${newDonation.id}`;
        this.loadDonations();
        this.closeForm();
      },
      error: (err) => {
        console.error('Error creating donation', err);
        this.isSubmitting = false;
      }
    });
  }

  closeSuccessModal() {
    this.successMessage = null;
  }
}
