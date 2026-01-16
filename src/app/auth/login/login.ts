import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FormInput, Button, Alert } from '../../shared';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, FormInput, Button, Alert],
  templateUrl: './login.html',
  styleUrl: './login.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  protected readonly isSubmitting = signal(false);
  protected readonly submitSuccess = signal(false);
  protected readonly loginError = signal<string | null>(null);

  protected readonly loginForm = this.fb.nonNullable.group({
    email: [
      '',
      [
        Validators.required,
        Validators.email,
        Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/),
      ],
    ],
    password: ['', [Validators.required]],
  });

  protected readonly emailErrors: Record<string, string> = {
    required: 'Email is required',
    email: 'Please enter a valid email address',
    pattern: 'Please enter a valid email address',
  };

  protected readonly passwordErrors: Record<string, string> = {
    required: 'Password is required',
  };

  protected async onSubmit(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.loginError.set(null);

    const { email, password } = this.loginForm.getRawValue();

    try {
      const result = await this.authService.login(email, password);

      this.isSubmitting.set(false);

      if (result.success) {
        this.submitSuccess.set(true);
        console.log('Login successful for:', email);
        // Navigate to home page after successful login
        this.router.navigate(['/']);
      } else {
        this.loginError.set(result.error || 'Login failed. Please try again.');
      }
    } catch (error) {
      this.isSubmitting.set(false);
      this.loginError.set('An unexpected error occurred. Please try again.');
    }
  }
}
