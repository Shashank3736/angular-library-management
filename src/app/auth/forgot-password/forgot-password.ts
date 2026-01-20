import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FormInput, Button, Alert } from '../../shared';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, FormInput, Button, Alert],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgotPassword {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  protected readonly currentStep = signal(1); // 1: Email, 2: Security Question, 3: New Password, 4: Success
  protected readonly isSubmitting = signal(false);
  protected readonly stepError = signal<string | null>(null);
  protected readonly securityQuestion = signal<string>('');
  protected readonly verifiedEmail = signal<string>('');

  // Step 1: Email Form
  protected readonly emailForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)]],
  });

  protected readonly emailErrors: Record<string, string> = {
    required: 'Email is required',
    email: 'Please enter a valid email address',
    pattern: 'Please enter a valid email address',
  };

  // Step 2: Security Question Form
  protected readonly securityForm = this.fb.nonNullable.group({
    answer: ['', [Validators.required]],
  });

  protected readonly securityErrors: Record<string, string> = {
    required: 'Answer is required',
  };

  // Step 3: Password Reset Form
  protected readonly passwordForm = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required]],
  }, { validators: this.passwordMatchValidator });

  protected readonly passwordErrors: Record<string, string> = {
    required: 'Password is required',
    minlength: 'Password must be at least 6 characters',
    passwordMismatch: 'Passwords do not match'
  };

  private passwordMatchValidator(g: any) {
    return g.get('newPassword').value === g.get('confirmPassword').value
      ? null
      : { passwordMismatch: true };
  }

  protected async onEmailSubmit(): Promise<void> {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.stepError.set(null);

    try {
      const { email } = this.emailForm.getRawValue();
      const result = await this.authService.getUserSecurityQuestion(email);

      if (result.success && result.question) {
        this.verifiedEmail.set(email);
        this.securityQuestion.set(result.question);
        this.currentStep.set(2);
      } else {
        this.stepError.set(result.error || 'User not found');
      }
    } catch (error) {
      console.error('Email submit error:', error);
      this.stepError.set('An unexpected error occurred.');
    } finally {
      this.isSubmitting.set(false);
    }
  }

  protected async onSecuritySubmit(): Promise<void> {
    if (this.securityForm.invalid) {
      this.securityForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.stepError.set(null);

    try {
      const { answer } = this.securityForm.getRawValue();
      const result = await this.authService.verifySecretAnswer(this.verifiedEmail(), answer);

      if (result.success) {
        this.currentStep.set(3);
      } else {
        this.stepError.set(result.error || 'Incorrect answer');
      }
    } catch (error) {
      console.error('Security question error:', error);
      this.stepError.set('An unexpected error occurred.');
    } finally {
      this.isSubmitting.set(false);
    }
  }

  protected async onPasswordSubmit(): Promise<void> {
    if (this.passwordForm.invalid) {
        // Handle cross-field validation error for confirmPassword
        if (this.passwordForm.errors?.['passwordMismatch']) {
             this.passwordForm.controls.confirmPassword.setErrors({ passwordMismatch: true });
        }
        this.passwordForm.markAllAsTouched();
        return;
    }

    this.isSubmitting.set(true);
    this.stepError.set(null);

    try {
      const { newPassword } = this.passwordForm.getRawValue();
      const result = await this.authService.resetPassword(this.verifiedEmail(), newPassword);

      if (result.success) {
        this.currentStep.set(4);
      } else {
        this.stepError.set(result.error || 'Failed to reset password');
      }
    } catch (error) {
      console.error('Password reset error:', error);
      this.stepError.set('An unexpected error occurred.');
    } finally {
      this.isSubmitting.set(false);
    }
  }

  protected navigateToLogin(): void {
    this.router.navigate(['/login']);
  }
}
