import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FormInput, FormSelect, Button, Alert, SelectOption } from '../../shared';
import { AuthService } from '../auth.service';

// Custom Validators
function alphabetsOnlyValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    const valid = /^[a-zA-Z\s]+$/.test(control.value);
    return valid ? null : { alphabetsOnly: true };
  };
}

function passwordStrengthValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    const value = control.value;
    const hasUppercase = /[A-Z]/.test(value);
    const hasLowercase = /[a-z]/.test(value);
    const hasDigit = /\d/.test(value);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(value);
    const valid = hasUppercase && hasLowercase && hasDigit && hasSpecial;
    return valid ? null : { passwordStrength: true };
  };
}

function minimumAgeValidator(minAge: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    const birthDate = new Date(control.value);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= minAge ? null : { minimumAge: { requiredAge: minAge, actualAge: age } };
  };
}

function digitsOnlyValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    const valid = /^\d+$/.test(control.value);
    return valid ? null : { digitsOnly: true };
  };
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, FormInput, FormSelect, Button, Alert],
  templateUrl: './register.html',
  styleUrl: './register.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Register {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  protected readonly isSubmitting = signal(false);
  protected readonly submitSuccess = signal(false);
  protected readonly registerError = signal<string | null>(null);

  // Country codes for dropdown
  protected readonly countryCodes: SelectOption[] = [
    { value: '+91', label: '+91 (India)' },
    { value: '+1', label: '+1 (USA)' },
    { value: '+44', label: '+44 (UK)' },
    { value: '+61', label: '+61 (Australia)' },
    { value: '+81', label: '+81 (Japan)' },
    { value: '+86', label: '+86 (China)' },
    { value: '+49', label: '+49 (Germany)' },
    { value: '+33', label: '+33 (France)' },
    { value: '+971', label: '+971 (UAE)' },
    { value: '+65', label: '+65 (Singapore)' },
  ];

  // Secret questions for dropdown
  protected readonly secretQuestions: SelectOption[] = [
    { value: 'birthplace', label: 'What is your birthplace?' },
    { value: 'pet', label: "What is your pet's name?" },
    { value: 'mother', label: "What is your mother's maiden name?" },
    { value: 'school', label: 'What was your first school?' },
    { value: 'movie', label: 'What is your favorite movie?' },
  ];

  // Calculate max date (14 years ago from today)
  protected readonly maxDateOfBirth: string = this.calculateMaxDateOfBirth();

  protected readonly registerForm = this.fb.nonNullable.group({
    memberName: ['', [Validators.required, Validators.minLength(3), alphabetsOnlyValidator()]],
    email: [
      '',
      [
        Validators.required,
        Validators.email,
        Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/),
      ],
    ],
    countryCode: ['', [Validators.required]],
    mobileNumber: [
      '',
      [Validators.required, digitsOnlyValidator(), Validators.minLength(8), Validators.maxLength(10)],
    ],
    addressLine1: ['', [Validators.required]],
    addressLine2: [''],
    city: ['', [Validators.required]],
    state: ['', [Validators.required]],
    pincode: ['', [Validators.required, digitsOnlyValidator(), Validators.minLength(4)]],
    dateOfBirth: ['', [Validators.required, minimumAgeValidator(14)]],
    password: ['', [Validators.required, Validators.minLength(8), passwordStrengthValidator()]],
    confirmPassword: ['', [Validators.required]],
    secretQuestion: ['', [Validators.required]],
    secretAnswer: ['', [Validators.required, Validators.minLength(2)]],
  });

  // Error messages
  protected readonly memberNameErrors: Record<string, string> = {
    required: 'Name must be at least 3 characters long and contain only letters.',
    minlength: 'Name must be at least 3 characters long and contain only letters.',
    alphabetsOnly: 'Name must be at least 3 characters long and contain only letters.',
  };

  protected readonly emailErrors: Record<string, string> = {
    required: 'Enter a valid email address.',
    email: 'Enter a valid email address.',
    pattern: 'Enter a valid email address.',
  };

  protected readonly mobileNumberErrors: Record<string, string> = {
    required: 'Enter a valid mobile number.',
    digitsOnly: 'Enter a valid mobile number.',
    minlength: 'Enter a valid mobile number.',
    maxlength: 'Enter a valid mobile number.',
  };

  protected readonly countryCodeErrors: Record<string, string> = {
    required: 'Please select a country code.',
  };

  protected readonly addressErrors: Record<string, string> = {
    required: 'Address must be at least 10 characters long.',
  };

  protected readonly cityErrors: Record<string, string> = {
    required: 'City is required.',
  };

  protected readonly stateErrors: Record<string, string> = {
    required: 'State is required.',
  };

  protected readonly pincodeErrors: Record<string, string> = {
    required: 'Pincode is required.',
    digitsOnly: 'Pincode must contain only digits.',
    minlength: 'Pincode must be at least 4 digits.',
  };

  protected readonly dateOfBirthErrors: Record<string, string> = {
    required: 'Date of birth is required.',
    minimumAge: 'Member must be 14 years old to create account.',
  };

  protected readonly passwordErrors: Record<string, string> = {
    required:
      'Password must be at least 8 characters and include a mix of uppercase, lowercase, number, and special character.',
    minlength:
      'Password must be at least 8 characters and include a mix of uppercase, lowercase, number, and special character.',
    passwordStrength:
      'Password must be at least 8 characters and include a mix of uppercase, lowercase, number, and special character.',
  };

  protected readonly confirmPasswordErrors: Record<string, string> = {
    required: 'Please confirm your password.',
  };

  protected readonly secretQuestionErrors: Record<string, string> = {
    required: 'Please select a secret question.',
  };

  protected readonly secretAnswerErrors: Record<string, string> = {
    required: 'Secret answer is required.',
    minlength: 'Secret answer must be at least 2 characters.',
  };

  protected get passwordsMatch(): boolean {
    return (
      this.registerForm.controls.password.value ===
      this.registerForm.controls.confirmPassword.value
    );
  }

  protected get showPasswordMismatch(): boolean {
    const confirmCtrl = this.registerForm.controls.confirmPassword;
    return confirmCtrl.touched && confirmCtrl.valid && !this.passwordsMatch;
  }

  protected get totalAddressLength(): number {
    const form = this.registerForm.controls;
    return (
      (form.addressLine1.value?.length || 0) +
      (form.addressLine2.value?.length || 0) +
      (form.city.value?.length || 0) +
      (form.state.value?.length || 0) +
      (form.pincode.value?.length || 0)
    );
  }

  protected get isAddressValid(): boolean {
    return this.totalAddressLength >= 10;
  }

  protected get isFormValid(): boolean {
    return this.registerForm.valid && this.passwordsMatch && this.isAddressValid;
  }

  private calculateMaxDateOfBirth(): string {
    const today = new Date();
    const maxDate = new Date(today.getFullYear() - 14, today.getMonth(), today.getDate());
    return maxDate.toISOString().split('T')[0];
  }

  protected onSubmit(): void {
    if (!this.isFormValid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.registerError.set(null);

    const formValue = this.registerForm.getRawValue();

    // Map form fields to match backend SignupRequest interface
    const signupRequest = {
      customerName: formValue.memberName,
      email: formValue.email,
      countryCode: formValue.countryCode,
      mobileNumber: formValue.mobileNumber,
      address: formValue.addressLine1, // Using addressLine1 as main address
      addressLine1: formValue.addressLine1,
      addressLine2: formValue.addressLine2,
      city: formValue.city,
      state: formValue.state,
      pinCode: formValue.pincode,
      dateOfBirth: formValue.dateOfBirth,
      password: formValue.password,
      confirmPassword: formValue.confirmPassword,
      secretQuestion: formValue.secretQuestion,
      secretAnswer: formValue.secretAnswer,
    };

    this.authService.signup(signupRequest).subscribe({
      next: (result) => {
        this.isSubmitting.set(false);

        if (result.success) {
          this.submitSuccess.set(true);
          console.log('Registration successful for:', formValue.email);
          console.log('Client ID:', result.client_id);
          // Navigate to login page after successful registration
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 1500);
        }
      },
      error: (result) => {
        this.isSubmitting.set(false);
        this.registerError.set(result.error || 'Registration failed. Please try again.');
      }
    });
  }

  protected onReset(): void {
    this.registerForm.reset();
    this.submitSuccess.set(false);
  }
}
