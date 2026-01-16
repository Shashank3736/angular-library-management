import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DonationsComponent } from './donations';
import { DonationsApiService } from './api';
import { of } from 'rxjs';
import { Donation } from './models';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

describe('DonationsComponent', () => {
  let component: DonationsComponent;
  let fixture: ComponentFixture<DonationsComponent>;
  let apiServiceSpy: { getDonations: any; createDonation: any };

  const mockDonations: Donation[] = [
    {
      id: 'D001',
      bookTitle: 'Test Book 1',
      author: 'Author 1',
      condition: 'Good',
      quantity: 1,
      status: 'Pending',
      submissionDate: '2023-01-01T00:00:00.000Z',
    },
  ];

  beforeEach(async () => {
    apiServiceSpy = {
      getDonations: vi.fn().mockReturnValue(of(mockDonations)),
      createDonation: vi.fn().mockImplementation((req) =>
        of({
          id: 'D999',
          ...req,
          status: 'Pending',
          submissionDate: new Date().toISOString(),
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [DonationsComponent, NoopAnimationsModule],
      providers: [{ provide: DonationsApiService, useValue: apiServiceSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(DonationsComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should load donations on init', () => {
    fixture.detectChanges();
    // Assuming donations is a signal based on error log
    expect(component.donations().length).toBe(1);
    expect(component.donations()[0].bookTitle).toBe('Test Book 1');
  });

  it('should toggle form visibility', () => {
    fixture.detectChanges();
    expect(component.showForm()).toBeFalsy(); // Assuming signal

    component.openForm();
    fixture.detectChanges();
    expect(component.showForm()).toBeTruthy();

    component.closeForm();
    fixture.detectChanges();
    expect(component.showForm()).toBeFalsy();
  });

  it('should submit a valid donation without file', () => {
    fixture.detectChanges();
    component.openForm();
    fixture.detectChanges();

    component.donationForm.patchValue({
      bookTitle: 'New Book',
      author: 'New Author',
      condition: 'New',
      quantity: 1,
    });

    component.onSubmit();

    expect(apiServiceSpy.createDonation).toHaveBeenCalledWith(
      expect.objectContaining({
        bookTitle: 'New Book',
        author: 'New Author',
        condition: 'New',
        quantity: 1,
      }),
    );
    expect(component.successMessage()).toBeTruthy(); // Assuming signal
    expect(component.showForm()).toBeFalsy();
  });

  it('should handle file selection', () => {
    fixture.detectChanges();
    component.openForm();

    const file = new File(['dummy content'], 'test.png', { type: 'image/png' });
    const event = { target: { files: [file] } };

    component.onFileSelected(event);

    expect(component.selectedFile()).toBe(file); // Assuming signal
    expect(component.fileError()).toBeNull(); // Assuming signal
  });

  it('should reject invalid file types', () => {
    fixture.detectChanges();
    component.openForm();

    const file = new File(['dummy content'], 'test.pdf', { type: 'application/pdf' });
    const event = { target: { files: [file] } };

    component.onFileSelected(event);

    expect(component.selectedFile()).toBeNull();
    expect(component.fileError()).toContain('Only images are supported');
  });
});
