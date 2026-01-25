import { Injectable, signal, computed, inject, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import {
    LoginRequest,
    LoginResponse,
    SignupRequest,
    SignupResponse,
    ApiResponse,
    CurrentUser,
    JwtPayload,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    VerifySecretAnswerRequest,
    ResetPasswordRequest,
    UserProfile,
    UpdateProfileRequest
} from '../models/auth.models';

const AUTH_TOKEN_KEY = 'auth_token';
const CURRENT_USER_KEY = 'current_user';

@Injectable({
    providedIn: 'root',
})
export class AuthService {
    private readonly http = inject(HttpClient);
    private readonly router = inject(Router);
    private readonly platformId = inject(PLATFORM_ID);
    private readonly _currentUser = signal<CurrentUser | null>(null);

    /** Computed signal for current user - read only */
    readonly currentUser = this._currentUser.asReadonly();

    /** Computed signal to check if user is logged in */
    readonly isLoggedIn = computed(() => this._currentUser() !== null);

    /** Check if we're running in the browser */
    private get isBrowser(): boolean {
        return isPlatformBrowser(this.platformId);
    }

    constructor() {
        if (this.isBrowser) {
            this.loadCurrentUser();
        }
    }

    /** Load current user from storage on app start */
    private loadCurrentUser(): void {
        if (!this.isBrowser) return;

        try {
            const token = localStorage.getItem(AUTH_TOKEN_KEY);
            const storedUser = localStorage.getItem(CURRENT_USER_KEY);

            if (token && storedUser) {
                // Verify token is not expired
                if (this.isTokenValid(token)) {
                    this._currentUser.set(JSON.parse(storedUser));
                } else {
                    // Token expired, clear storage
                    this.clearAuthData();
                }
            }
        } catch {
            this.clearAuthData();
        }
    }

    /**
     * Decode JWT token to extract payload
     */
    private decodeToken(token: string): JwtPayload | null {
        try {
            const parts = token.split('.');
            if (parts.length !== 3) {
                return null;
            }

            const payload = parts[1];
            const decoded = atob(payload);
            return JSON.parse(decoded);
        } catch {
            return null;
        }
    }

    /**
     * Check if token is valid and not expired
     */
    private isTokenValid(token: string): boolean {
        const decoded = this.decodeToken(token);
        if (!decoded) return false;

        // Check if token is expired (exp is in seconds, Date.now() is in milliseconds)
        const currentTime = Math.floor(Date.now() / 1000);
        return decoded.exp > currentTime;
    }

    /**
     * Store JWT token and user data
     */
    private storeAuthData(token: string, user: CurrentUser): void {
        if (!this.isBrowser) return;

        localStorage.setItem(AUTH_TOKEN_KEY, token);
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
        this._currentUser.set(user);
    }

    /**
     * Clear authentication data
     */
    private clearAuthData(): void {
        if (!this.isBrowser) return;

        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(CURRENT_USER_KEY);
        this._currentUser.set(null);
    }

    /**
     * Extract user information from JWT token
     */
    private getUserFromToken(token: string): CurrentUser | null {
        const decoded = this.decodeToken(token);
        if (!decoded) return null;
        return {
            email: decoded.sub,
            name: decoded.customerName,
            role: (decoded.roles?.[0].toLowerCase() as 'admin' | 'member' | 'user' | 'staff') || 'member',
            publicId: decoded.userPublicId || '',
            countryCode: '',
            mobileNumber: '',
            addressLine1: '',
            addressLine2: '',
            city: '',
            state: '',
            pincode: '',
        };
    }

    /**
     * Get stored JWT token
     */
    getToken(): string | null {
        if (!this.isBrowser) return null;
        return localStorage.getItem(AUTH_TOKEN_KEY);
    }

    /**
     * Check if user is authenticated
     */
    isAuthenticated(): boolean {
        const token = this.getToken();
        return token !== null && this.isTokenValid(token);
    }

    /**
     * Get the current user's public ID (for API calls like borrowing books)
     */
    getUserPublicId(): string | null {
        const user = this._currentUser();
        return user?.publicId || null;
    }

    /**
     * Login with email and password
     * @returns Observable with success status and optional error message
     */
    login(email: string, password: string): Observable<{ success: boolean; error?: string }> {
        const loginRequest: LoginRequest = { email, password };

        return this.http.post<LoginResponse>(
            `${environment.apiBaseUrl}${environment.auth.loginEndpoint}`,
            loginRequest
        ).pipe(
            map((response: LoginResponse) => {
                // Extract JWT token
                const token = response.jwString;

                // Decode token to get user info
                const user = this.getUserFromToken(token);

                if (!user) {
                    return { success: false, error: 'Invalid token received from server' };
                }

                // Store auth data
                this.storeAuthData(token, user);

                return { success: true };
            }),
            catchError((error: HttpErrorResponse) => {
                // Handle 400 Bad Request (Incorrect Credentials)
                if (error.status === 400) {
                    const errorMessage = typeof error.error === 'string'
                        ? error.error
                        : 'Incorrect Credentials';
                    return throwError(() => ({ success: false, error: errorMessage }));
                }

                // Handle other errors
                const errorMessage = error.error?.message || 'Login failed. Please try again.';
                return throwError(() => ({ success: false, error: errorMessage }));
            })
        );
    }

    /**
     * Register a new user
     * @returns Observable with success status, client_id, and optional error message
     */
    signup(userData: SignupRequest): Observable<{ success: boolean; client_id?: string; error?: string }> {
        return this.http.post<SignupResponse>(
            `${environment.apiBaseUrl}${environment.auth.signupEndpoint}`,
            userData
        ).pipe(
            map((response: SignupResponse) => {
                return {
                    success: true,
                    client_id: response.client_id
                };
            }),
            catchError((error: HttpErrorResponse) => {
                // Handle 400 Bad Request (User Already Exists / Validation Error)
                if (error.status === 400) {
                    // Check if response is ApiResponse format
                    if (error.error?.status === 'ERROR') {
                        const apiError = error.error as ApiResponse<null>;
                        return throwError(() => ({
                            success: false,
                            error: apiError.message
                        }));
                    }

                    // Handle plain text error
                    const errorMessage = typeof error.error === 'string'
                        ? error.error
                        : 'Registration failed. Please check your information.';
                    return throwError(() => ({ success: false, error: errorMessage }));
                }

                // Handle other errors
                const errorMessage = error.error?.message || 'Registration failed. Please try again.';
                return throwError(() => ({ success: false, error: errorMessage }));
            })
        );
    }

    /** 
     * Logout current user 
     */
    logout(): void {
        this.clearAuthData();
        this.router.navigate(['/login']);
    }

    /** 
     * Check if current user is admin 
     */
    isAdmin(): boolean {
        const user = this._currentUser();
        return user?.role === 'admin';
    }

    /**
     * Check if current user is staff
     */
    isStaff(): boolean {
        const user = this._currentUser();
        return user?.role === 'staff';
    }

    /**
     * Check if account is locked (kept for backward compatibility)
     * Note: Account locking is now handled by backend
     */
    isAccountLocked(email: string): boolean {
        // This is now handled by the backend
        return false;
    }

    /**
     * Update current user profile
     */
    updateProfile(data: UpdateProfileRequest): Observable<ApiResponse<UserProfile>> {
        return this.http.put<ApiResponse<UserProfile>>(`${environment.apiBaseUrl}/profile`, data)
            .pipe(
                catchError((error: HttpErrorResponse) => {
                    const errorMessage = error.error?.message || 'Failed to update profile';
                    return throwError(() => new Error(errorMessage));
                })
            );
    }

    /**
     * Get user profile data
     */
    getProfile(): Observable<ApiResponse<UserProfile>> {
        return this.http.get<ApiResponse<UserProfile>>(`${environment.apiBaseUrl}/profile`);
    }

    /**
     * Get user security question for password recovery
     */
    getUserSecurityQuestion(email: string): Observable<{ success: boolean; question?: string; error?: string }> {
        const payload: ForgotPasswordRequest = { email };

        return this.http.post<ForgotPasswordResponse>(
            `${environment.apiBaseUrl}${environment.auth.forgotPasswordEndpoint}`,
            payload
        ).pipe(
            map(response => {
                if (response.success && response.secretQuestion) {
                    return { success: true, question: response.secretQuestion };
                } else {
                    return { success: false, error: response.message || 'Failed to retrieve security question' };
                }
            }),
            catchError((error: HttpErrorResponse) => {
                const errorMessage = error.error?.message || 'User not found';
                return Promise.resolve({ success: false, error: errorMessage });
            })
        );
    }

    /**
     * Verify security answer for password recovery
     */
    verifySecretAnswer(email: string, answer: string): Observable<{ success: boolean; error?: string }> {
        const payload: VerifySecretAnswerRequest = {
            email,
            secretAnswer: answer
        };

        return this.http.post<ApiResponse<string>>(
            `${environment.apiBaseUrl}${environment.auth.verifyAnswerEndpoint}`,
            payload
        ).pipe(
            map(response => {
                if (response.status === 'SUCCESS') {
                    return { success: true };
                } else {
                    return { success: false, error: response.message || 'Verification failed' };
                }
            }),
            catchError((error: HttpErrorResponse) => {
                const errorMessage = error.error?.message || 'Incorrect answer';
                return Promise.resolve({ success: false, error: errorMessage });
            })
        );
    }

    /**
     * Reset password
     */
    resetPassword(email: string, newPassword: string, secretAnswer?: string): Observable<{ success: boolean; error?: string }> {
        // Note: The API typically requires the secretAnswer again for security, 
        // or a token from the previous step. Based on the user request, 
        // the reset endpoint takes email, secretAnswer, newPassword, confirmNewPassword.

        // Use the passed secretAnswer or we might need to store it in the service if not passed
        // For now, let's assume the component will pass it.

        const payload: ResetPasswordRequest = {
            email,
            secretAnswer: secretAnswer || '', // This might be an issue if not passed
            newPassword,
            confirmNewPassword: newPassword
        };

        return this.http.post<ApiResponse<string>>(
            `${environment.apiBaseUrl}${environment.auth.resetPasswordEndpoint}`,
            payload
        ).pipe(
            map(response => {
                if (response.status === 'SUCCESS') {
                    return { success: true };
                } else {
                    return { success: false, error: response.message || 'Failed to reset password' };
                }
            }),
            catchError((error: HttpErrorResponse) => {
                const errorMessage = error.error?.message || 'Failed to reset password';
                return Promise.resolve({ success: false, error: errorMessage });
            })
        );
    }

    /**
     * Get user security question for password recovery
     * Note: This is a placeholder. Backend API needs to be implemented.
     */
    getUserSecurityQuestion(email: string): { success: boolean; question?: string; error?: string } {
        // TODO: Implement actual API call when backend is ready
        // For now, return a mock security question
        return {
            success: true,
            question: 'What is your birthplace?'
        };
    }

    /**
     * Verify security answer for password recovery
     * Note: This is a placeholder. Backend API needs to be implemented.
     */
    verifySecretAnswer(email: string, answer: string): { success: boolean; error?: string } {
        // TODO: Implement actual API call when backend is ready
        // For now, always return success
        return { success: true };
    }

    /**
     * Reset password
     * Note: This is a placeholder. Backend API needs to be implemented.
     */
    resetPassword(email: string, newPassword: string): { success: boolean; error?: string } {
        // TODO: Implement actual API call when backend is ready
        // For now, always return success
        return { success: true };
    }
}
