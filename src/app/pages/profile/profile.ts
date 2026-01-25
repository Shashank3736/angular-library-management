import { ChangeDetectionStrategy, Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { FormInput, Button, Alert } from '../../shared';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-profile',
  imports: [CommonModule, ReactiveFormsModule, FormInput, Button, Alert],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  // Member data from auth service
  protected readonly memberData = signal({
    name: '',
    email: '',
    countryCode: '',
    mobileNumber: '',
    address: '', // New field for single string address
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    dateOfBirth: '',
    role: '',
    currentBorrows: 0,
    totalBorrowHistory: 0,
    overdueBooks: 0,
    totalUnpaidFine: 0,
    isDefaulter: false,
    memberSince: '',
  });

  protected readonly isEditing = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly updateSuccess = signal(false);
  protected readonly updateError = signal<string | null>(null);

  protected readonly profileForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    countryCode: ['', [Validators.required]],
    mobileNumber: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(10)]],
    addressLine1: ['', [Validators.required]],
    addressLine2: [''],
    city: ['', [Validators.required]],
    state: ['', [Validators.required]],
    pincode: ['', [Validators.required, Validators.minLength(4)]],
  });

  protected readonly nameErrors: Record<string, string> = {
    required: 'Name is required',
    minlength: 'Name must be at least 3 characters',
  };

  protected readonly emailErrors: Record<string, string> = {
    required: 'Email is required',
    email: 'Please enter a valid email address',
  };

  protected readonly mobileErrors: Record<string, string> = {
    required: 'Mobile number is required',
    minlength: 'Mobile number must be at least 8 digits',
    maxlength: 'Mobile number cannot exceed 10 digits',
  };

  protected readonly addressErrors: Record<string, string> = {
    required: 'This field is required',
  };

  protected readonly pincodeErrors: Record<string, string> = {
    required: 'Pincode is required',
    minlength: 'Pincode must be at least 4 digits',
  };

  ngOnInit(): void {
    this.loadUserData();
  }

  private loadUserData(): void {
    this.authService.getProfile().subscribe({
      next: (response) => {
        if (response.status === 'SUCCESS' && response.data) {
          const data = response.data;
          this.memberData.set({
            name: data.customerName,
            email: data.email,
            countryCode: data.countryCode,
            mobileNumber: data.mobileNumber,
            address: data.address,
            // Map address to addressLine1 for form compatibility if needed, 
            // but keep original fields empty as we don't have them split
            addressLine1: data.address,
            addressLine2: '',
            city: '',
            state: '',
            pincode: '',
            dateOfBirth: data.dateOfBirth || '',
            role: data.role,
            currentBorrows: data.currentBorrows,
            totalBorrowHistory: data.totalBorrowHistory,
            overdueBooks: data.overdueBooks,
            totalUnpaidFine: data.totalUnpaidFine,
            isDefaulter: data.isDefaulter,
            memberSince: data.memberSince || ''
          });
        }
      },
      error: (err) => {
        console.error('Failed to load profile', err);
        // Fallback or redirect could happen here
      }
    });
  }

  protected get formattedAddress(): string {
    const data = this.memberData();
    // If we have the full address from API, use it
    if (data.address) {
      return data.address;
    }
    // Fallback to parts if using the old way or if address is empty
    const parts = [
      data.addressLine1,
      data.addressLine2,
      data.city,
      data.state,
      data.pincode,
    ].filter(Boolean);
    return parts.join(', ');
  }

  protected get formattedMobile(): string {
    const data = this.memberData();
    return `${data.countryCode} ${data.mobileNumber}`;
  }

  protected startEditing(): void {
    const data = this.memberData();
    this.profileForm.patchValue({
      name: data.name,
      email: data.email,
      countryCode: data.countryCode,
      mobileNumber: data.mobileNumber,
      addressLine1: data.addressLine1,
      addressLine2: data.addressLine2,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
    });
    this.isEditing.set(true);
    this.updateSuccess.set(false);
    this.updateError.set(null);
  }

  protected cancelEditing(): void {
    this.isEditing.set(false);
    this.profileForm.reset();
  }

  protected onSubmit(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.updateError.set(null);

    const formValue = this.profileForm.getRawValue();

    // Construct address string from parts
    const addressParts = [
      formValue.addressLine1,
      formValue.addressLine2,
      formValue.city,
      formValue.state,
      formValue.pincode
    ].filter(part => part && part.trim().length > 0);

    const fullAddress = addressParts.join(', ');

    const requestData = {
      customerName: formValue.name,
      countryCode: formValue.countryCode,
      mobileNumber: formValue.mobileNumber,
      address: fullAddress
    };

    this.authService.updateProfile(requestData).subscribe({
      next: (response) => {
        this.isSubmitting.set(false);
        if (response.status === 'SUCCESS') {
          // Reload user data
          this.loadUserData();
          this.isEditing.set(false);
          this.updateSuccess.set(true);
        } else {
          this.updateError.set(response.message || 'Failed to update profile. Please try again.');
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.updateError.set(err.message || 'Failed to update profile. Please try again.');
      }
    });
  }

  protected logout(): void {
    console.log('Logging out...');
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}

