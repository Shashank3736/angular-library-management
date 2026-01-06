import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FormInput, Button, Alert } from '../../shared';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, FormInput, Button, Alert],
  templateUrl: './register.html',
  styleUrl: './register.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Register {
  private readonly fb = inject(FormBuilder);

  protected readonly isSubmitting = signal(false);
  protected readonly submitSuccess = signal(false);

  protected readonly registerForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
  });

  protected readonly fullNameErrors: Record<string, string> = {
    required: 'Full name is required',
    minlength: 'Name must be at least 2 characters',
  };

  protected readonly emailErrors: Record<string, string> = {
    required: 'Email is required',
    email: 'Please enter a valid email address',
    pattern: 'Please enter a valid email address',
  };

  protected readonly passwordErrors: Record<string, string> = {
    required: 'Password is required',
    minlength: 'Password must be at least 8 characters',
  };

  protected readonly confirmPasswordErrors: Record<string, string> = {
    required: 'Please confirm your password',
  };

  protected get passwordsMatch(): boolean {
    return this.registerForm.controls.password.value === this.registerForm.controls.confirmPassword.value;
  }

  protected get showPasswordMismatch(): boolean {
    const confirmCtrl = this.registerForm.controls.confirmPassword;
    return confirmCtrl.touched && confirmCtrl.valid && !this.passwordsMatch;
  }

  protected onSubmit(): void {
    if (this.registerForm.invalid || !this.passwordsMatch) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    // Simulate API call
    setTimeout(() => {
      this.isSubmitting.set(false);
      this.submitSuccess.set(true);
      console.log('Registration data:', this.registerForm.value);
    }, 1500);
  }
}
