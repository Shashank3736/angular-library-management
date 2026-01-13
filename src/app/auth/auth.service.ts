import { Injectable, signal, computed, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type UserRole = 'admin' | 'member';

export interface User {
    email: string;
    password: string;
    name: string;
    role: UserRole;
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
    role: UserRole;
    countryCode: string;
    mobileNumber: string;
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    pincode: string;
}

export interface LoginAttempts {
    email: string;
    attempts: number;
    lockedAt: Date | null;
}

const USERS_STORAGE_KEY = 'library_users';
const CURRENT_USER_KEY = 'library_current_user';
const LOGIN_ATTEMPTS_KEY = 'library_login_attempts';
const MAX_LOGIN_ATTEMPTS = 3;

// Test user credentials (member)
const TEST_USER: User = {
    email: 'test@library.com',
    password: 'Test@123',
    name: 'Test User',
    role: 'member',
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

// Admin test user
const ADMIN_USER: User = {
    email: 'admin@library.com',
    password: 'Admin@123',
    name: 'Admin User',
    role: 'admin',
    countryCode: '+91',
    mobileNumber: '9999999999',
    addressLine1: 'Admin Office',
    addressLine2: 'Library HQ',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    dateOfBirth: '1985-01-01',
    secretQuestion: 'company',
    secretAnswer: 'library',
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
            this.initializeTestUsers();
            this.migratePasswordsIfNeeded();
            this.loadCurrentUser();
        }
    }

    /** Initialize test users in storage if not exists */
    private initializeTestUsers(): void {
        if (!this.isBrowser) return;

        const users = this.getStoredUsers();

        // Add test user if not exists
        if (!users.find((u) => u.email === TEST_USER.email)) {
            users.push(TEST_USER);
        }

        // Add admin user if not exists
        if (!users.find((u) => u.email === ADMIN_USER.email)) {
            users.push(ADMIN_USER);
        }

        this.saveUsers(users);
    }

    /** Migrate plain text passwords to hashed passwords (one-time migration) */
    private async migratePasswordsIfNeeded(): Promise<void> {
        if (!this.isBrowser) return;

        const migrationKey = 'library_passwords_migrated';
        if (localStorage.getItem(migrationKey)) {
            return; // Already migrated
        }

        const users = this.getStoredUsers();
        let needsUpdate = false;

        for (const user of users) {
            // Check if password looks like a hash (64 hex characters for SHA-256)
            if (!/^[a-f0-9]{64}$/i.test(user.password)) {
                // Password is plain text, hash it
                user.password = await this.hashPassword(user.password);
                needsUpdate = true;
            }
        }

        if (needsUpdate) {
            this.saveUsers(users);
        }

        localStorage.setItem(migrationKey, 'true');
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

    /** Hash password using Web Crypto API (SHA-256) */
    private async hashPassword(password: string): Promise<string> {
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }

    /** Get login attempts for an email */
    private getLoginAttempts(email: string): LoginAttempts {
        if (!this.isBrowser) return { email, attempts: 0, lockedAt: null };

        try {
            const stored = localStorage.getItem(LOGIN_ATTEMPTS_KEY);
            if (stored) {
                const allAttempts: LoginAttempts[] = JSON.parse(stored);
                const userAttempts = allAttempts.find(a => a.email.toLowerCase() === email.toLowerCase());
                return userAttempts || { email, attempts: 0, lockedAt: null };
            }
        } catch {
            // Ignore errors
        }
        return { email, attempts: 0, lockedAt: null };
    }

    /** Save login attempts */
    private saveLoginAttempts(attempts: LoginAttempts): void {
        if (!this.isBrowser) return;

        try {
            const stored = localStorage.getItem(LOGIN_ATTEMPTS_KEY);
            let allAttempts: LoginAttempts[] = stored ? JSON.parse(stored) : [];

            // Remove existing entry for this email
            allAttempts = allAttempts.filter(a => a.email.toLowerCase() !== attempts.email.toLowerCase());

            // Add updated attempts
            allAttempts.push(attempts);

            localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify(allAttempts));
        } catch {
            // Ignore errors
        }
    }

    /** Reset login attempts for an email */
    private resetLoginAttempts(email: string): void {
        if (!this.isBrowser) return;

        try {
            const stored = localStorage.getItem(LOGIN_ATTEMPTS_KEY);
            if (stored) {
                let allAttempts: LoginAttempts[] = JSON.parse(stored);
                allAttempts = allAttempts.filter(a => a.email.toLowerCase() !== email.toLowerCase());
                localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify(allAttempts));
            }
        } catch {
            // Ignore errors
        }
    }

    /** Check if account is locked */
    isAccountLocked(email: string): boolean {
        const attempts = this.getLoginAttempts(email);
        return attempts.attempts >= MAX_LOGIN_ATTEMPTS;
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
            role: user.role,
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
        // Check if account is locked
        if (this.isAccountLocked(email)) {
            return { success: false, error: 'Your account is locked. Please contact support.' };
        }

        const users = this.getStoredUsers();
        const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

        if (!user) {
            // Track failed attempt even for non-existent users (security best practice)
            const attempts = this.getLoginAttempts(email);
            attempts.attempts++;

            if (attempts.attempts >= MAX_LOGIN_ATTEMPTS) {
                attempts.lockedAt = new Date();
            }

            this.saveLoginAttempts(attempts);

            if (attempts.attempts >= MAX_LOGIN_ATTEMPTS) {
                return { success: false, error: 'Your account is locked. Please contact support.' };
            }

            return { success: false, error: 'Invalid email or password.' };
        }

        // Hash the provided password and compare
        const hashedPassword = await this.hashPassword(password);

        if (user.password !== hashedPassword) {
            // Incorrect password - track failed attempt
            const attempts = this.getLoginAttempts(email);
            attempts.attempts++;

            if (attempts.attempts >= MAX_LOGIN_ATTEMPTS) {
                attempts.lockedAt = new Date();
                this.saveLoginAttempts(attempts);
                return { success: false, error: 'Your account is locked. Please contact support.' };
            }

            this.saveLoginAttempts(attempts);
            return { success: false, error: 'Invalid email or password.' };
        }

        // Successful login - reset attempts
        this.resetLoginAttempts(email);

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

    /** Check if current user is admin */
    isAdmin(): boolean {
        const user = this._currentUser();
        return user?.role === 'admin';
    }

    /**
     * Register a new user
     * @returns true if registration successful, error message if failed
     */
    async register(userData: Omit<User, 'password' | 'role'> & { password: string; role?: UserRole }): Promise<{ success: boolean; error?: string }> {
        const users = this.getStoredUsers();

        // Check if email already exists
        if (users.find((u) => u.email.toLowerCase() === userData.email.toLowerCase())) {
            return { success: false, error: 'An account with this email already exists.' };
        }

        // Hash the password
        const hashedPassword = await this.hashPassword(userData.password);

        const newUser: User = {
            email: userData.email,
            password: hashedPassword,
            name: userData.name,
            role: userData.role || 'member', // Default to member if not specified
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
}
