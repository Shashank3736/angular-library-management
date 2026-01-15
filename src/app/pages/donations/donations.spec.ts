import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DonationsComponent } from './donations';
import { DonationsApiService } from './api';
import { of } from 'rxjs';
import { CreateDonationRequest, Donation } from './models';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

describe('DonationsComponent', () => {
  let component: DonationsComponent;
  let fixture: ComponentFixture<DonationsComponent>;

  const mockDonations: Donation[] = [
    {
        id: 'D001',
        bookTitle: 'Test Book 1',
        author: 'Author 1',
        condition: 'Good',
        quantity: 1,
        status: 'Pending',
        submissionDate: '2023-01-01T00:00:00.000Z'
    }
  ];

  let donationsServiceMock: any;

  beforeEach(async () => {
    donationsServiceMock = {
      getDonations: vi.fn().mockReturnValue(of(mockDonations)),
      createDonation: vi.fn().mockImplementation((req) => of({
        id: 'D999',
        ...req,
        status: 'Pending',
        submissionDate: new Date().toISOString()
      } as Donation))
    };

    await TestBed.configureTestingModule({
      imports: [DonationsComponent, NoopAnimationsModule]
    })
    .overrideComponent(DonationsComponent, {
      set: {
        providers: [
          { provide: DonationsApiService, useValue: donationsServiceMock }
        ]
      }
    })
    .compileComponents();

    fixture = TestBed.createComponent(DonationsComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should load donations on init', () => {
    fixture.detectChanges();
    const donations = component.donations();
    expect(donations.length).toBe(1);
    expect(donations[0].bookTitle).toBe('Test Book 1');
  });

  it('should toggle form visibility', () => {
    fixture.detectChanges(); // Init state check
    expect(component.showForm()).toBeFalsy();

    component.openForm();
    expect(component.showForm()).toBeTruthy();

    component.closeForm();
    expect(component.showForm()).toBeFalsy();
    // We avoid calling fixture.detectChanges() repeatedly here to avoid NG0100
    // in this specific test environment setup, as we are testing logic.
  });

  it('should submit a valid donation without file', () => {
    fixture.detectChanges();
    component.openForm();

    component.donationForm.patchValue({
      bookTitle: 'New Book',
      author: 'New Author',
      condition: 'New',
      quantity: 1
    });

    component.onSubmit();

    expect(donationsServiceMock.createDonation).toHaveBeenCalledWith(expect.objectContaining({
        bookTitle: 'New Book',
        author: 'New Author',
        condition: 'New',
        quantity: 1
    }));
    expect(component.successMessage()).toBeTruthy();
    expect(component.showForm()).toBeFalsy();
  });

  it('should handle file selection', () => {
    fixture.detectChanges();
    component.openForm();

    const file = new File(['dummy content'], 'test.png', { type: 'image/png' });
    const event = { target: { files: [file] } };

    component.onFileSelected(event);

    expect(component.selectedFile()).toBe(file);
    expect(component.fileError()).toBeNull();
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
