import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DonationService } from './api';
import { Donation, BookCondition } from './models';

@Component({
  selector: 'app-donations',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './donations.html',
  styleUrl: './donations.css'
})
export class Donations implements OnInit {
  donationForm: FormGroup;
  donations = signal<Donation[]>([]);
  isLoading = signal(false);
  isSubmitting = signal(false);
  successMessage = signal('');
  photoPreview = signal<string | null>(null);

  readonly conditions: BookCondition[] = ['New', 'Good', 'Fair', 'Poor'];

  constructor(
    private fb: FormBuilder,
    private donationService: DonationService
  ) {
    this.donationForm = this.fb.group({
      bookTitle: ['', Validators.required],
      author: ['', Validators.required],
      condition: ['Good', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      photo: [null]
    });
  }

  ngOnInit(): void {
    this.loadDonations();
  }

  loadDonations(): void {
    this.isLoading.set(true);
    this.donationService.getDonations().subscribe({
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

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        this.photoPreview.set(e.target?.result as string);
      };
      reader.readAsDataURL(file);

      this.donationForm.patchValue({ photo: file });
    }
  }

  onSubmit(): void {
    if (this.donationForm.valid) {
      this.isSubmitting.set(true);
      this.successMessage.set('');

      const formValue = this.donationForm.value;
      const donationData = {
        bookTitle: formValue.bookTitle,
        author: formValue.author,
        condition: formValue.condition,
        quantity: formValue.quantity,
        photoUrl: this.photoPreview() || undefined
      };

      this.donationService.submitDonation(donationData).subscribe({
        next: (newDonation) => {
          this.donations.update(items => [newDonation, ...items]);
          this.isSubmitting.set(false);
          this.successMessage.set('Donation submitted successfully!');
          this.donationForm.reset({
            condition: 'Good',
            quantity: 1
          });
          this.photoPreview.set(null);

          // Clear success message after 3 seconds
          setTimeout(() => this.successMessage.set(''), 5000);
        },
        error: (err) => {
          console.error('Error submitting donation', err);
          this.isSubmitting.set(false);
        }
      });
    } else {
      this.donationForm.markAllAsTouched();
    }
  }
}
