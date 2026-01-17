import { Injectable, signal, computed, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface User {
    email: string;
    password: string;
    name: string;
    countryCode: string;
    mobileNumber: string;
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    pincode: string;
    dateOfBirth: string;
    secretQuestion: string;
    secretAnswer: string;
}

export interface CurrentUser {
    email: string;
    name: string;
    countryCode: string;
    mobileNumber: string;
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    pincode: string;
}

const USERS_STORAGE_KEY = 'library_users';
const CURRENT_USER_KEY = 'library_current_user';

// Test user credentials
const TEST_USER: User = {
    email: 'test@library.com',
    // SHA-256 hash of 'Test@123'
    password: '8776f108e247ab1e2b323042c049c266407c81fbad41bde1e8dfc1bb66fd267e',
    name: 'Test User',
    countryCode: '+91',
    mobileNumber: '9876543210',
    addressLine1: '123 Library Street',
    addressLine2: 'Book District',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    dateOfBirth: '1990-01-01',
    secretQuestion: 'pet',
    secretAnswer: 'fluffy',
};

@Injectable({
    providedIn: 'root',
})
export class AuthService {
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
            this.initializeTestUser();
            this.loadCurrentUser();
        }
    }

    /**
     * Hash password using SHA-256
     */
    private async hashPassword(password: string): Promise<string> {
        if (!this.isBrowser) return password;

        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
        return hashHex;
    }

    /** Initialize test user in storage if not exists */
    private initializeTestUser(): void {
        if (!this.isBrowser) return;

        const users = this.getStoredUsers();
        if (!users.find((u) => u.email === TEST_USER.email)) {
            users.push(TEST_USER);
            this.saveUsers(users);
        }
    }

    /** Load current user from storage on app start */
    private loadCurrentUser(): void {
        if (!this.isBrowser) return;

        try {
            const stored = localStorage.getItem(CURRENT_USER_KEY);
            if (stored) {
                this._currentUser.set(JSON.parse(stored));
            }
        } catch {
            localStorage.removeItem(CURRENT_USER_KEY);
        }
    }

    /** Get all registered users from storage */
    private getStoredUsers(): User[] {
        if (!this.isBrowser) return [];

        try {
            const stored = localStorage.getItem(USERS_STORAGE_KEY);
            return stored ? JSON.parse(stored) : [];
        } catch {
            return [];
        }
    }

    /** Save users to storage */
    private saveUsers(users: User[]): void {
        if (!this.isBrowser) return;
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    }

    /** Extract CurrentUser from full User object */
    private toCurrentUser(user: User): CurrentUser {
        return {
            email: user.email,
            name: user.name,
            countryCode: user.countryCode,
            mobileNumber: user.mobileNumber,
            addressLine1: user.addressLine1,
            addressLine2: user.addressLine2,
            city: user.city,
            state: user.state,
            pincode: user.pincode,
        };
    }

    /**
     * Attempt to login with email and password
     * @returns true if login successful, error message if failed
     */
    async login(email: string, password: string): Promise<{ success: boolean; error?: string }> {
        const users = this.getStoredUsers();
        const userIndex = users.findIndex((u) => u.email.toLowerCase() === email.toLowerCase());

        if (userIndex === -1) {
            return { success: false, error: 'No account found with this email address.' };
        }

        const user = users[userIndex];
        const hashedPassword = await this.hashPassword(password);

        if (user.password === hashedPassword) {
            // Password match (hashed)
        } else if (user.password === password) {
            // Lazy migration: Match plaintext
            console.log('Migrating password for user:', user.email);
            user.password = hashedPassword;
            users[userIndex] = user;
            this.saveUsers(users);
        } else {
            return { success: false, error: 'Incorrect password. Please try again.' };
        }

        const currentUser = this.toCurrentUser(user);
        this._currentUser.set(currentUser);

        if (this.isBrowser) {
            localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
        }

        return { success: true };
    }

    /** Logout current user */
    logout(): void {
        this._currentUser.set(null);
        if (this.isBrowser) {
            localStorage.removeItem(CURRENT_USER_KEY);
        }
    }

    /**
     * Register a new user
     * @returns true if registration successful, error message if failed
     */
    async register(userData: Omit<User, 'password'> & { password: string }): Promise<{ success: boolean; error?: string }> {
        const users = this.getStoredUsers();

        // Check if email already exists
        if (users.find((u) => u.email.toLowerCase() === userData.email.toLowerCase())) {
            return { success: false, error: 'An account with this email already exists.' };
        }

        const hashedPassword = await this.hashPassword(userData.password);

        const newUser: User = {
            email: userData.email,
            password: hashedPassword,
            name: userData.name,
            countryCode: userData.countryCode,
            mobileNumber: userData.mobileNumber,
            addressLine1: userData.addressLine1,
            addressLine2: userData.addressLine2,
            city: userData.city,
            state: userData.state,
            pincode: userData.pincode,
            dateOfBirth: userData.dateOfBirth,
            secretQuestion: userData.secretQuestion,
            secretAnswer: userData.secretAnswer,
        };

        users.push(newUser);
        this.saveUsers(users);

        return { success: true };
    }

    /**
     * Update current user profile
     */
    updateProfile(updates: Partial<CurrentUser>): { success: boolean; error?: string } {
        const current = this._currentUser();
        if (!current) {
            return { success: false, error: 'No user logged in.' };
        }

        const users = this.getStoredUsers();
        const userIndex = users.findIndex((u) => u.email.toLowerCase() === current.email.toLowerCase());

        if (userIndex === -1) {
            return { success: false, error: 'User not found.' };
        }

        // Update user in storage
        users[userIndex] = { ...users[userIndex], ...updates };
        this.saveUsers(users);

        // Update current user signal
        const updatedCurrentUser = this.toCurrentUser(users[userIndex]);
        this._currentUser.set(updatedCurrentUser);

        if (this.isBrowser) {
            localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updatedCurrentUser));
        }

        return { success: true };
    }

    /**
     * Get user's security question
     */
    getUserSecurityQuestion(email: string): { success: boolean; question?: string; error?: string } {
        const users = this.getStoredUsers();
        const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

        if (!user) {
            return { success: false, error: 'No account found with this email address.' };
        }

        if (!user.secretQuestion) {
            return { success: false, error: 'No security question set for this account.' };
        }

        return { success: true, question: user.secretQuestion };
    }

    /**
     * Verify user's security answer
     */
    verifySecretAnswer(email: string, answer: string): { success: boolean; error?: string } {
        const users = this.getStoredUsers();
        const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

        if (!user) {
            return { success: false, error: 'User not found.' };
        }

        if (user.secretAnswer.toLowerCase() !== answer.toLowerCase()) {
            return { success: false, error: 'Incorrect answer.' };
        }

        return { success: true };
    }

    /**
     * Reset user's password
     */
    async resetPassword(email: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
        const users = this.getStoredUsers();
        const userIndex = users.findIndex((u) => u.email.toLowerCase() === email.toLowerCase());

        if (userIndex === -1) {
            return { success: false, error: 'User not found.' };
        }

        // Update password
        const hashedPassword = await this.hashPassword(newPassword);
        users[userIndex].password = hashedPassword;
        this.saveUsers(users);

        return { success: true };
    }
}
