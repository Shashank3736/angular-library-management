import { Component, OnInit, signal, inject } from '@angular/core';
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
  private fb = inject(FormBuilder);
  private donationsService = inject(DonationsApiService);

  donations = signal<Donation[]>([]);
  donationForm!: FormGroup;
  isLoading = signal(false);
  isSubmitting = signal(false);
  showForm = signal(false);
  successMessage = signal<string | null>(null);
  selectedFile = signal<File | null>(null);
  fileError = signal<string | null>(null);

  conditions = BOOK_CONDITIONS;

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
    this.isLoading.set(true);
    this.donationsService.getDonations().subscribe({
      next: (data) => {
        this.donations.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Error loading donations', err);
        this.isLoading.set(false);
      }
    });
  }

  openForm() {
    this.showForm.set(true);
    this.selectedFile.set(null);
    this.fileError.set(null);
    this.donationForm.reset({
      bookTitle: '',
      author: '',
      condition: '',
      quantity: 1,
      photo: null
    });
  }

  closeForm() {
    this.showForm.set(false);
    this.selectedFile.set(null);
    this.fileError.set(null);
    this.donationForm.reset();
  }

  onReset() {
    this.selectedFile.set(null);
    this.fileError.set(null);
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
        this.fileError.set("Only images are supported.");
        this.selectedFile.set(null);
        return;
      }
      this.fileError.set(null);
      this.selectedFile.set(file);
    }
  }

  onSubmit() {
    if (this.donationForm.invalid) {
      this.donationForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    const formValue = this.donationForm.value;

    const currentFile = this.selectedFile();
    if (currentFile) {
      const reader = new FileReader();
      reader.readAsDataURL(currentFile);
      reader.onload = () => {
        this.submitDonation(formValue, reader.result as string);
      };
      reader.onerror = (error) => {
        console.error('Error reading file:', error);
        this.isSubmitting.set(false);
        this.fileError.set("Failed to process image.");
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

    this.donationsService.createDonation(createRequest).subscribe({
      next: (newDonation) => {
        this.isSubmitting.set(false);
        this.successMessage.set(`Donation submitted successfully! Reference ID: ${newDonation.id}`);
        this.loadDonations();
        this.closeForm();
      },
      error: (err) => {
        console.error('Error creating donation', err);
        this.isSubmitting.set(false);
      }
    });
  }

  closeSuccessModal() {
    this.successMessage.set(null);
  }
}
