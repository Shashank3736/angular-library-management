import { Book, BorrowedBook } from '../books/models';

/**
 * API Response wrapper from backend
 */
export interface ApiResponse<T> {
    status: 'SUCCESS' | 'ERROR';
    message: string;
    data: T;
    timestamp: string;
}

/**
 * Fine record from backend API
 */
export interface ApiFine {
    id: number;
    amount: number;
    reason?: string;
    paid: boolean;
    createdAt: string;
    paidAt?: string;
    bookTitle?: string;
    issuedDate?: string;
    dueDate?: string;
}

/**
 * Payment method options
 */
export enum PaymentMethod {
    CARD = 'CARD',
    UPI = 'UPI',
    ONLINE = 'ONLINE'
}

/**
 * Payment record from backend API
 */
export interface ApiPaymentRecord {
    paymentId: string;
    receiptNumber: string;
    paymentDate: string;
    paymentMethod: string;
    totalAmount: number;
    fineCount: number;
}

/**
 * Fine status
 */
export enum FineStatus {
    UNPAID = 'UNPAID',
    PAID = 'PAID'
}

/**
 * Overdue book with calculated fine information
 */
export interface OverdueBook extends BorrowedBook {
    book: Book;
    dueDate: string; // ISO date string
    daysOverdue: number;
    fineAmount: number; // ₹5 per day
}

/**
 * Fine record
 */
export interface Fine {
    fineId: string;
    bookId: string;
    bookTitle: string;
    bookAuthor: string;
    borrowedDate: string;
    dueDate: string;
    daysOverdue: number;
    fineAmount: number;
    status: FineStatus;
    paidDate?: string; // ISO date string, only present when status is PAID
    paymentId?: string; // Reference to payment record
}

/**
 * Payment record for a transaction
 */
export interface PaymentRecord {
    paymentId: string;
    userId: string;
    userName: string;
    userEmail: string;
    fineIds: string[]; // List of fine IDs paid in this transaction
    totalAmount: number;
    paymentMethod: PaymentMethod;
    paymentDate: string; // ISO date string
    transactionId: string; // Unique transaction identifier
    receiptNumber: string;
}

/**
 * Payment receipt data structure
 */
export interface PaymentReceipt {
    receiptNumber: string;
    transactionId: string;
    paymentDate: string;
    userName: string;
    userEmail: string;
    userMobile: string;
    items: {
        bookTitle: string;
        bookAuthor: string;
        bookId: string;
        daysOverdue: number;
        fineAmount: number;
    }[];
    totalAmount: number;
    paymentMethod: PaymentMethod;
}

/**
 * Payment processing result
 */
export interface PaymentResult {
    success: boolean;
    message: string;
    paymentId?: string;
    receiptNumber?: string;
}

/**
 * Card payment details
 */
export interface CardPaymentDetails {
    cardNumber: string;
    cardholderName: string;
    expiryMonth: string;
    expiryYear: string;
    cvv: string;
}

/**
 * UPI payment details
 */
export interface UpiPaymentDetails {
    upiId: string;
}
