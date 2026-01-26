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
    email: ['', [Validators.required, Validators.email, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)]],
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

  protected onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.loginError.set(null);

    const { email, password } = this.loginForm.getRawValue();

    this.authService.login(email, password).subscribe({
      next: (result) => {
        this.isSubmitting.set(false);

        if (result.success) {
          this.submitSuccess.set(true);
          console.log('Login successful for:', email);

          // Navigate based on user role
          if (this.authService.isStaff()) {
            this.router.navigate(['/staff']);
          } else if (this.authService.isAdmin()) {
            this.router.navigate(['/admin']);
          } else {
            this.router.navigate(['/']);
          }
        }
      },
      error: (result) => {
        this.isSubmitting.set(false);
        this.loginError.set(result.error || 'Login failed. Please try again.');
      }
    });
  }
}
