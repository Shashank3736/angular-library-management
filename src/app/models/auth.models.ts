/**
 * Authentication API Models
 * These interfaces match the backend API documentation
 */

// Login request/response
export interface LoginRequest {
    email: string;
    password: string;
}

export interface LoginResponse {
    jwString: string;
}

// Signup request/response
export interface SignupRequest {
    customerName: string;
    email: string;
    countryCode: string;
    mobileNumber: string;
    address: string;
    dateOfBirth: string;
    password: string;
    confirmPassword: string;
    secretQuestion: string;
    secretAnswer: string;
}

export interface SignupResponse {
    client_id: string;
}

// Forgot Password Request/Response Models
export interface ForgotPasswordRequest {
    email: string;
}

export interface ForgotPasswordResponse {
    success: boolean;
    email: string;
    secretQuestion: string;
    message: string | null;
}

export interface VerifySecretAnswerRequest {
    email: string;
    secretAnswer: string;
}

export interface ResetPasswordRequest {
    email: string;
    secretAnswer: string;
    newPassword: string;
    confirmNewPassword: string;
}

// Standard API response wrapper
export interface ApiResponse<T> {
    status: 'SUCCESS' | 'ERROR';
    message: string;
    data: T | null;
    timestamp: string;
}

// JWT Token payload (decoded)
export interface JwtPayload {
    [x: string]: any;
    sub: string; // email
    customerName: string; // alternative name field
    userPublicId: string; // user's public ID for API calls
    roles: string[];
    exp: number; // expiration timestamp
    iat: number; // issued at timestamp
}

// Current user state
export interface CurrentUser {
    email: string;
    name: string;
    role: 'admin' | 'member' | 'user' | 'staff';
    publicId: string; // user's public ID for API calls
    client_id?: string;
    countryCode: string;
    mobileNumber: string;
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    pincode: string;
}

export interface UserProfile {
    publicId: string;
    customerName: string;
    email: string;
    countryCode: string;
    mobileNumber: string;
    address: string;
    dateOfBirth: string | null;
    role: string;
    currentBorrows: number;
    totalBorrowHistory: number;
    overdueBooks: number;
    totalUnpaidFine: number;
    isDefaulter: boolean;
    memberSince: string | null;
}

export interface UpdateProfileRequest {
    customerName: string;
    countryCode: string;
    mobileNumber: string;
    address: string;
}
