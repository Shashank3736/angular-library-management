import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Complaint, CreateComplaintRequest, UpdateComplaintRequest, ComplaintTrackingInfo, ComplaintCategory, ResolveComplaintRequest, RejectComplaintRequest, ComplaintActionRequest } from './models';

/**
 * API Response wrapper
 */
interface ApiResponse<T> {
    status: 'SUCCESS' | 'ERROR';
    message: string;
    data: T;
    timestamp: string;
}

/**
 * Paginated API response wrapper
 */
interface PageResponse<T> {
    content: T[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
    first: boolean;
    last: boolean;
}

/**
 * Complaints API Service
 * Handles all complaint-related API calls
 */
@Injectable({
    providedIn: 'root'
})
export class ComplaintsApiService {
    private readonly http = inject(HttpClient);
    private readonly API_URL = environment.apiBaseUrl;

    /**
     * Get all complaints for the current user (paginated)
     * @param page - Page number (default: 0)
     * @param size - Page size (default: 10)
     * @param sortBy - Sort field (default: createdAt)
     * @param direction - Sort direction (default: desc)
     * @returns Observable of paginated complaints
     */
    getComplaints(
        page: number = 0,
        size: number = 10,
        sortBy: string = 'createdAt',
        direction: string = 'desc'
    ): Observable<Complaint[]> {
        const params = {
            page: page.toString(),
            size: size.toString(),
            sortBy,
            direction
        };

        return this.http.get<ApiResponse<PageResponse<Complaint>>>(`${this.API_URL}/complaints/my`, { params }).pipe(
            map((response: ApiResponse<PageResponse<Complaint>>) => {
                if (response.status === 'SUCCESS' && response.data?.content) {
                    return response.data.content;
                }
                return [];
            }),
            catchError(error => {
                console.error('Error fetching complaints:', error);
                // Return empty array on error to prevent UI breakage
                return of([]);
            })
        );
    }

    /**
     * Create a new complaint
     * @param request - Complaint creation request
     * @returns Observable of created complaint
     */
    createComplaint(request: CreateComplaintRequest): Observable<Complaint> {
        return this.http.post<ApiResponse<Complaint>>(`${this.API_URL}/complaints`, request).pipe(
            map((response: ApiResponse<Complaint>) => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data;
                }
                throw new Error(response.message || 'Failed to create complaint');
            }),
            tap(() => console.log('API: createComplaint emitted')),
            catchError(error => {
                console.error('Error creating complaint:', error);
                throw error;
            })
        );
    }

    /**
     * Update an existing complaint
     * @param id - Complaint ID to update
     * @param request - Update request with fields to modify
     * @returns Observable of updated complaint
     */
    updateComplaint(id: string, request: UpdateComplaintRequest): Observable<Complaint> {
        return this.http.put<ApiResponse<Complaint>>(`${this.API_URL}/complaints/${id}`, request).pipe(
            map((response: ApiResponse<Complaint>) => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data;
                }
                throw new Error(response.message || 'Failed to update complaint');
            }),
            tap(() => console.log('API: updateComplaint emitted')),
            catchError(error => {
                console.error('Error updating complaint:', error);
                throw error;
            })
        );
    }

    /**
     * Get a specific complaint by ID
     * @param id - Complaint ID
     * @returns Observable of complaint or undefined
     */
    getComplaintById(id: string): Observable<Complaint | undefined> {
        return this.http.get<ApiResponse<Complaint>>(`${this.API_URL}/complaints/${id}`).pipe(
            map((response: ApiResponse<Complaint>) => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data;
                }
                return undefined;
            }),
            tap(() => console.log('API: getComplaintById emitted')),
            catchError(error => {
                console.error('Error fetching complaint:', error);
                return of(undefined);
            })
        );
    }

    /**
     * Track complaint status
     * @param id - Complaint ID
     * @returns Observable of complaint tracking info
     */
    trackComplaint(id: string): Observable<ComplaintTrackingInfo | undefined> {
        return this.http.get<ApiResponse<ComplaintTrackingInfo>>(`${this.API_URL}/complaints/${id}/track`).pipe(
            map((response: ApiResponse<ComplaintTrackingInfo>) => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data;
                }
                return undefined;
            }),
            tap(() => console.log('API: trackComplaint emitted')),
            catchError(error => {
                console.error('Error tracking complaint:', error);
                return of(undefined);
            })
        );
    }

    // ==================== STAFF COMPLAINT MANAGEMENT ====================

    /**
     * Get assigned complaints for staff (paginated)
     * @param page - Page number (default: 0)
     * @param size - Page size (default: 10)
     * @param sortBy - Sort field (default: createdAt)
     * @param direction - Sort direction (default: desc)
     * @returns Observable of paginated complaints
     */
    getStaffComplaints(
        page: number = 0,
        size: number = 10,
        sortBy: string = 'createdAt',
        direction: string = 'desc'
    ): Observable<Complaint[]> {
        const params = {
            page: page.toString(),
            size: size.toString(),
            sortBy,
            direction
        };

        return this.http.get<ApiResponse<PageResponse<Complaint>>>(`${this.API_URL}/staff/complaints`, { params }).pipe(
            map((response: ApiResponse<PageResponse<Complaint>>) => {
                if (response.status === 'SUCCESS' && response.data?.content) {
                    return response.data.content;
                }
                return [];
            }),
            catchError(error => {
                console.error('Error fetching staff complaints:', error);
                return of([]);
            })
        );
    }

    /**
     * Get complaint details for staff
     * @param id - Complaint ID
     * @returns Observable of complaint or undefined
     */
    getStaffComplaintById(id: string): Observable<Complaint | undefined> {
        return this.http.get<ApiResponse<Complaint>>(`${this.API_URL}/staff/complaints/${id}`).pipe(
            map((response: ApiResponse<Complaint>) => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data;
                }
                return undefined;
            }),
            catchError(error => {
                console.error('Error fetching staff complaint details:', error);
                return of(undefined);
            })
        );
    }

    /**
     * Mark complaint as in progress
     * @param id - Complaint ID
     * @returns Observable of updated complaint
     */
    markComplaintInProgress(id: string): Observable<Complaint> {
        const request: ComplaintActionRequest = {
            action: 'IN_PROGRESS',
            response: 'Complaint marked as in progress',
            notes: ''
        };
        return this.http.post<ApiResponse<Complaint>>(`${this.API_URL}/staff/complaints/${id}/in-progress`, request).pipe(
            map((response: ApiResponse<Complaint>) => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data;
                }
                throw new Error(response.message || 'Failed to mark complaint as in progress');
            }),
            catchError(error => {
                console.error('Error marking complaint as in progress:', error);
                throw error;
            })
        );
    }

    /**
     * Resolve a complaint (staff)
     * @param id - Complaint ID
     * @param request - Resolve request with response and notes
     * @returns Observable of resolved complaint
     */
    resolveComplaint(id: string, request: ResolveComplaintRequest): Observable<Complaint> {
        const actionRequest: ComplaintActionRequest = {
            action: 'RESOLVE',
            response: request.response,
            notes: request.notes
        };
        return this.http.post<ApiResponse<Complaint>>(`${this.API_URL}/staff/complaints/${id}/resolve`, actionRequest).pipe(
            map((response: ApiResponse<Complaint>) => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data;
                }
                throw new Error(response.message || 'Failed to resolve complaint');
            }),
            catchError(error => {
                console.error('Error resolving complaint:', error);
                throw error;
            })
        );
    }

    /**
     * Reject a complaint (staff)
     * @param id - Complaint ID
     * @param request - Reject request with response and notes
     * @returns Observable of rejected complaint
     */
    rejectComplaint(id: string, request: RejectComplaintRequest): Observable<Complaint> {
        const actionRequest: ComplaintActionRequest = {
            action: 'REJECT',
            response: request.response,
            notes: request.notes
        };
        return this.http.post<ApiResponse<Complaint>>(`${this.API_URL}/staff/complaints/${id}/reject`, actionRequest).pipe(
            map((response: ApiResponse<Complaint>) => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data;
                }
                throw new Error(response.message || 'Failed to reject complaint');
            }),
            catchError(error => {
                console.error('Error rejecting complaint:', error);
                throw error;
            })
        );
    }

    // ==================== ADMIN COMPLAINT MANAGEMENT ====================

    /**
     * Get all complaints for admin (paginated)
     * @param page - Page number (default: 0)
     * @param size - Page size (default: 10)
     * @param sortBy - Sort field (default: createdAt)
     * @param direction - Sort direction (default: desc)
     * @returns Observable of paginated complaints
     */
    getAdminComplaints(
        page: number = 0,
        size: number = 10,
        sortBy: string = 'createdAt',
        direction: string = 'desc'
    ): Observable<Complaint[]> {
        const params = {
            page: page.toString(),
            size: size.toString(),
            sortBy,
            direction
        };

        return this.http.get<ApiResponse<PageResponse<Complaint>>>(`${this.API_URL}/admin/complaints`, { params }).pipe(
            map((response: ApiResponse<PageResponse<Complaint>>) => {
                if (response.status === 'SUCCESS' && response.data?.content) {
                    return response.data.content;
                }
                return [];
            }),
            catchError(error => {
                console.error('Error fetching admin complaints:', error);
                return of([]);
            })
        );
    }

    /**
     * Get escalated complaints for admin (paginated)
     * @param page - Page number (default: 0)
     * @param size - Page size (default: 10)
     * @param sortBy - Sort field (default: createdAt)
     * @param direction - Sort direction (default: desc)
     * @returns Observable of paginated escalated complaints
     */
    getEscalatedComplaints(
        page: number = 0,
        size: number = 10,
        sortBy: string = 'createdAt',
        direction: string = 'desc'
    ): Observable<Complaint[]> {
        const params = {
            page: page.toString(),
            size: size.toString(),
            sortBy,
            direction
        };

        return this.http.get<ApiResponse<PageResponse<Complaint>>>(`${this.API_URL}/admin/complaints/escalated`, { params }).pipe(
            map((response: ApiResponse<PageResponse<Complaint>>) => {
                if (response.status === 'SUCCESS' && response.data?.content) {
                    return response.data.content;
                }
                return [];
            }),
            catchError(error => {
                console.error('Error fetching escalated complaints:', error);
                return of([]);
            })
        );
    }

    /**
     * Get complaint details for admin
     * @param id - Complaint ID
     * @returns Observable of complaint or undefined
     */
    getAdminComplaintById(id: string): Observable<Complaint | undefined> {
        return this.http.get<ApiResponse<Complaint>>(`${this.API_URL}/admin/complaints/${id}`).pipe(
            map((response: ApiResponse<Complaint>) => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data;
                }
                return undefined;
            }),
            catchError(error => {
                console.error('Error fetching admin complaint details:', error);
                return of(undefined);
            })
        );
    }

    /**
     * Resolve a complaint (admin)
     * @param id - Complaint ID
     * @param request - Resolve request with response and notes
     * @returns Observable of resolved complaint
     */
    adminResolveComplaint(id: string, request: ResolveComplaintRequest): Observable<Complaint> {
        const actionRequest: ComplaintActionRequest = {
            action: 'RESOLVE',
            response: request.response,
            notes: request.notes
        };
        return this.http.post<ApiResponse<Complaint>>(`${this.API_URL}/admin/complaints/${id}/resolve`, actionRequest).pipe(
            map((response: ApiResponse<Complaint>) => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data;
                }
                throw new Error(response.message || 'Failed to resolve complaint');
            }),
            catchError(error => {
                console.error('Error resolving complaint as admin:', error);
                throw error;
            })
        );
    }

    /**
     * Reject a complaint (admin - final rejection)
     * @param id - Complaint ID
     * @param request - Reject request with response and notes
     * @returns Observable of rejected complaint
     */
    adminRejectComplaint(id: string, request: RejectComplaintRequest): Observable<Complaint> {
        const actionRequest: ComplaintActionRequest = {
            action: 'REJECT',
            response: request.response,
            notes: request.notes
        };
        return this.http.post<ApiResponse<Complaint>>(`${this.API_URL}/admin/complaints/${id}/reject`, actionRequest).pipe(
            map((response: ApiResponse<Complaint>) => {
                if (response.status === 'SUCCESS' && response.data) {
                    return response.data;
                }
                throw new Error(response.message || 'Failed to reject complaint');
            }),
            catchError(error => {
                console.error('Error rejecting complaint as admin:', error);
                throw error;
            })
        );
    }
}

/**
 * Fallback mock data service for development/testing when API is unavailable
 * This can be used as a fallback or for testing purposes
 */
export class ComplaintsMockService {
    private static MOCK_COMPLAINTS: Complaint[] = [
        {
            complaintId: 'CMP-001',
            category: ComplaintCategory.STAFF_BEHAVIOR,
            // membershipId removed or optional, adding complainantName
            complainantName: 'Test User',
            subject: 'Slow service at counter',
            description: 'I had to wait for 20 minutes to return a book.',
            contactPreference: 'EMAIL',
            status: 'OPEN',
            createdAt: new Date(Date.now() - 86400000).toISOString(),
            updatedAt: new Date(Date.now() - 86400000).toISOString()
        },
        {
            complaintId: 'CMP-002',
            category: ComplaintCategory.BOOK_DAMAGE,
            complainantName: 'Another User',
            subject: 'Torn pages in Harry Potter',
            description: 'The copy of Harry Potter has torn pages in chapter 3.',
            contactPreference: 'PHONE',
            status: 'RESOLVED',
            createdAt: new Date(Date.now() - 172800000).toISOString(),
            updatedAt: new Date(Date.now() - 172800000).toISOString()
        }
    ];

    static getComplaints(): Observable<Complaint[]> {
        return of([...this.MOCK_COMPLAINTS]).pipe(tap(() => console.log('MOCK: getComplaints emitted')));
    }

    static createComplaint(request: CreateComplaintRequest): Observable<Complaint> {
        const newComplaint: Complaint = {
            complaintId: `CMP-${Date.now()}`,
            subject: request.subject,
            description: request.description,
            category: request.category,
            complainantName: 'Current User', // Mock complainant name
            contactPreference: 'EMAIL', // Mock contact preference
            status: 'OPEN',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        this.MOCK_COMPLAINTS.unshift(newComplaint);
        return of(newComplaint).pipe(tap(() => console.log('MOCK: createComplaint emitted')));
    }

    static updateComplaint(id: string, request: UpdateComplaintRequest): Observable<Complaint> {
        const index = this.MOCK_COMPLAINTS.findIndex(c => c.complaintId === id);
        if (index === -1) {
            throw new Error('Complaint not found');
        }

        const updatedComplaint = {
            ...this.MOCK_COMPLAINTS[index],
            ...request
        };
        this.MOCK_COMPLAINTS[index] = updatedComplaint;
        return of(updatedComplaint).pipe(tap(() => console.log('MOCK: updateComplaint emitted')));
    }

    static getComplaintById(id: string): Observable<Complaint | undefined> {
        const complaint = this.MOCK_COMPLAINTS.find(c => c.complaintId === id);
        return of(complaint).pipe(tap(() => console.log('MOCK: getComplaintById emitted')));
    }

    static trackComplaint(id: string): Observable<ComplaintTrackingInfo | undefined> {
        const complaint = this.MOCK_COMPLAINTS.find(c => c.complaintId === id);
        if (!complaint) {
            return of(undefined);
        }
        return of({
            id: complaint.complaintId,
            status: complaint.status,
            currentStage: complaint.status === 'OPEN' ? 'In Progress' : 'Completed',
            estimatedResolutionDate: complaint.status === 'OPEN' ? new Date(Date.now() + 86400000 * 3).toISOString() : undefined,
            notes: complaint.status === 'RESOLVED' ? 'Complaint has been resolved' : undefined
        }).pipe(tap(() => console.log('MOCK: trackComplaint emitted')));
    }
}
