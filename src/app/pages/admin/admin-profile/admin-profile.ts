import { Component, inject, computed, signal, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../auth/auth.service';

@Component({
    selector: 'app-admin-profile',
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './admin-profile.html',
    styleUrl: './admin-profile.css',
})
export class AdminProfile implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly router = inject(Router);
    private readonly authService = inject(AuthService);

    readonly currentUser = computed(() => this.authService.currentUser());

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

    ngOnInit(): void {
        this.loadUserData();
    }

    private loadUserData(): void {
        const user = this.currentUser();
        if (user) {
            this.profileForm.patchValue({
                name: user.name || '',
                email: user.email || '',
                countryCode: user.countryCode || '+91',
                mobileNumber: user.mobileNumber || '',
                addressLine1: user.addressLine1 || '',
                addressLine2: user.addressLine2 || '',
                city: user.city || '',
                state: user.state || '',
                pincode: user.pincode || '',
            });
        }
    }

    protected get formattedAddress(): string {
        const user = this.currentUser();
        if (!user) return '';
        const parts = [
            user.addressLine1,
            user.addressLine2,
            user.city,
            user.state,
            user.pincode,
        ].filter(Boolean);
        return parts.join(', ');
    }

    protected get formattedMobile(): string {
        const user = this.currentUser();
        if (!user) return '';
        return `${user.countryCode || ''} ${user.mobileNumber || ''}`.trim();
    }

    protected startEditing(): void {
        this.loadUserData();
        this.isEditing.set(true);
        this.updateSuccess.set(false);
        this.updateError.set(null);
    }

    protected cancelEditing(): void {
        this.isEditing.set(false);
        this.profileForm.reset();
        this.loadUserData();
    }

    protected onSubmit(): void {
        if (this.profileForm.invalid) {
            this.profileForm.markAllAsTouched();
            return;
        }

        this.isSubmitting.set(true);
        this.updateError.set(null);

        const formValue = this.profileForm.getRawValue();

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
                    this.isEditing.set(false);
                    this.updateSuccess.set(true);
                    setTimeout(() => this.updateSuccess.set(false), 3000);
                    // Note: Local currentUser signal is not updated here as API returns UserProfile 
                    // which differs from CurrentUser structure (address fields).
                    // A page reload would refresh the data.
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
        this.authService.logout();
        this.router.navigate(['/login']);
    }

    protected getUserInitials(): string {
        const user = this.currentUser();
        if (!user || !user.name) return 'A';
        const nameStr = String(user.name).trim();
        if (!nameStr) return 'A';
        const names = nameStr.split(' ');
        if (names.length >= 2) {
            return (names[0][0] + names[names.length - 1][0]).toUpperCase();
        }
        return names[0].substring(0, 2).toUpperCase();
    }
}
