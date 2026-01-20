import { ChangeDetectionStrategy, Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { FormInput, Button, Alert } from '../../shared';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, FormInput, Button, Alert],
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
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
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
    const user = this.authService.currentUser();
    if (user) {
      this.memberData.set({
        name: user.name,
        email: user.email,
        countryCode: user.countryCode,
        mobileNumber: user.mobileNumber,
        addressLine1: user.addressLine1,
        addressLine2: user.addressLine2,
        city: user.city,
        state: user.state,
        pincode: user.pincode,
      });
    } else {
      // Redirect to login if not authenticated
      this.router.navigate(['/login']);
    }
  }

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

  protected async onSubmit(): Promise<void> {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.updateError.set(null);

    try {
      const formValue = this.profileForm.getRawValue();
      const result = await this.authService.updateProfile({
        name: formValue.name,
        email: formValue.email,
        countryCode: formValue.countryCode,
        mobileNumber: formValue.mobileNumber,
        addressLine1: formValue.addressLine1,
        addressLine2: formValue.addressLine2 || '',
        city: formValue.city,
        state: formValue.state,
        pincode: formValue.pincode,
      });

      if (result.success) {
        // Reload user data
        this.loadUserData();
        this.isEditing.set(false);
        this.updateSuccess.set(true);
        console.log('Profile updated successfully');
      } else {
        this.updateError.set(result.error || 'Failed to update profile. Please try again.');
      }
    } catch (error) {
      console.error('Profile update error:', error);
      this.updateError.set('An unexpected error occurred. Please try again.');
    } finally {
      this.isSubmitting.set(false);
    }
  }

  protected logout(): void {
    console.log('Logging out...');
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}

