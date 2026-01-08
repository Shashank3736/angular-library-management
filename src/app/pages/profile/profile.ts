import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { FormInput, Button, Alert } from '../../shared';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, FormInput, Button, Alert],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  // Member data (this would come from the api)
  protected readonly memberData = signal({
    name: 'John Doe',
    email: 'john.doe@example.com',
    countryCode: '+91',
    mobileNumber: '9876543210',
    addressLine1: '123 Main Street',
    addressLine2: 'Apartment 4B',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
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

  protected get formattedAddress(): string {
    const data = this.memberData();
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

    // Simulate API call
    setTimeout(() => {
      this.memberData.set({
        name: this.profileForm.value.name!,
        email: this.profileForm.value.email!,
        countryCode: this.profileForm.value.countryCode!,
        mobileNumber: this.profileForm.value.mobileNumber!,
        addressLine1: this.profileForm.value.addressLine1!,
        addressLine2: this.profileForm.value.addressLine2 || '',
        city: this.profileForm.value.city!,
        state: this.profileForm.value.state!,
        pincode: this.profileForm.value.pincode!,
      });
      this.isSubmitting.set(false);
      this.isEditing.set(false);
      this.updateSuccess.set(true);
      console.log('Profile updated:', this.profileForm.value);
    }, 1500);
  }

  protected logout(): void {
    // Clear session data (in a real app, this would clear tokens, user data, etc.)
    console.log('Logging out...');

    // Clear any stored session data
    sessionStorage.clear();
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');

    // Navigate to login page
    this.router.navigate(['/login']);
  }
}
