import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Complaint, CreateComplaintRequest, UpdateComplaintRequest, ComplaintStatus } from './models';

// Mock data
const MOCK_COMPLAINTS: Complaint[] = [
    {
        id: 'C001',
        category: 'Service',
        membershipId: 'MEM123',
        title: 'Slow service at counter',
        description: 'I had to wait for 20 minutes to return a book.',
        contactPreference: 'Email',
        status: 'Open',
        createdAt: new Date(Date.now() - 86400000).toISOString() // Yesterday
    },
    {
        id: 'C002',
        category: 'Book Condition',
        membershipId: 'MEM456',
        title: 'Torn pages in Harry Potter',
        description: 'The copy of Harry Potter has torn pages in chapter 3.',
        contactPreference: 'Phone',
        status: 'Resolved',
        createdAt: new Date(Date.now() - 172800000).toISOString() // 2 days ago
    }
];

export class ComplaintsApiService {

    static getComplaints(): Observable<Complaint[]> {
        return of([...MOCK_COMPLAINTS]).pipe(tap(() => console.log('API: getComplaints emitted')));
    }

    static createComplaint(request: CreateComplaintRequest): Observable<Complaint> {
        const newComplaint: Complaint = {
            id: `C${Date.now()}`,
            ...request,
            status: 'Open',
            createdAt: new Date().toISOString()
        };
        MOCK_COMPLAINTS.unshift(newComplaint);
        return of(newComplaint).pipe(tap(() => console.log('API: createComplaint emitted')));
    }

    static updateComplaint(id: string, request: UpdateComplaintRequest): Observable<Complaint> {
        const index = MOCK_COMPLAINTS.findIndex(c => c.id === id);
        if (index === -1) {
            throw new Error('Complaint not found');
        }

        const updatedComplaint = {
            ...MOCK_COMPLAINTS[index],
            ...request
        };
        MOCK_COMPLAINTS[index] = updatedComplaint;
        return of(updatedComplaint).pipe(tap(() => console.log('API: updateComplaint emitted')));
    }

    static getComplaintById(id: string): Observable<Complaint | undefined> {
        const complaint = MOCK_COMPLAINTS.find(c => c.id === id);
        return of(complaint).pipe(tap(() => console.log('API: getComplaintById emitted')));
    }
}
