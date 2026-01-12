import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Reservations } from './reservations';
import { BookApiService } from '../books/api';
import { of } from 'rxjs';
import { Book, AvailabilityStatus } from '../books/models';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';

describe('Reservations', () => {
    let component: Reservations;
    let fixture: ComponentFixture<Reservations>;

    const mockBooks: Book[] = [
        {
            bookId: 'B001',
            title: 'Test Book 1',
            author: 'Author 1',
            category: 'Fiction',
            availabilityStatus: AvailabilityStatus.AVAILABLE
        },
        {
            bookId: 'B002',
            title: 'Test Book 2',
            author: 'Author 2',
            category: 'Science',
            availabilityStatus: AvailabilityStatus.BORROWED
        }
    ];

    beforeAll(() => {
        TestBed.resetTestEnvironment();
        TestBed.initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting());
    });

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [Reservations]
        }).compileComponents();

        // Mock API calls
        vi.spyOn(BookApiService, 'getAllBooks').mockReturnValue(of(mockBooks));
        vi.spyOn(BookApiService, 'getUserBorrowedBooks').mockReturnValue(of([
            { bookId: 'B002', borrowedDate: new Date().toISOString() }
        ]));
        vi.spyOn(BookApiService, 'getUserBorrowHistory').mockReturnValue(of([
            {
                bookId: 'B001',
                borrowedDate: new Date(Date.now() - 1000000).toISOString(),
                returnedDate: new Date().toISOString()
            }
        ]));

        fixture = TestBed.createComponent(Reservations);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should load and display currently borrowed books', () => {
        expect(component.currentlyBorrowed.length).toBe(1);
        expect(component.currentlyBorrowed[0].bookId).toBe('B002');
        expect(component.currentlyBorrowed[0].book.title).toBe('Test Book 2');
    });

    it('should load and display borrowing history', () => {
        expect(component.borrowingHistory.length).toBe(1);
        expect(component.borrowingHistory[0].bookId).toBe('B001');
        expect(component.borrowingHistory[0].book.title).toBe('Test Book 1');
    });
});
