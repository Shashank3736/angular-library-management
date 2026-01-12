import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';
import { Donations } from './donations';
import { DonationService } from './api';
import { of } from 'rxjs';
import { By } from '@angular/platform-browser';

// Initialize Angular test environment
try {
  TestBed.initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting());
} catch {
  // Ignore if already initialized
}

describe('Donations Component', () => {
  let component: Donations;
  let fixture: ComponentFixture<Donations>;
  let mockDonationService: any;

  beforeEach(async () => {
    mockDonationService = {
      getDonations: () => of([]),
      submitDonation: (d: any) => of({
        ...d,
        id: '123',
        status: 'Pending',
        submissionDate: new Date().toISOString()
      })
    };

    await TestBed.configureTestingModule({
      imports: [Donations],
      providers: [
        { provide: DonationService, useValue: mockDonationService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Donations);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with empty donations list', () => {
    expect(component.donations().length).toBe(0);
  });

  it('should have invalid form initially', () => {
    expect(component.donationForm.valid).toBeFalsy();
  });

  it('should validate required fields', () => {
    // Manually mark fields as touched to trigger validation messages in UI
    component.donationForm.markAllAsTouched();
    fixture.detectChanges();

    expect(component.donationForm.valid).toBeFalsy();
    const errorMessages = fixture.debugElement.queryAll(By.css('.error-message'));
    expect(errorMessages.length).toBeGreaterThan(0);
  });

  it('should submit form when valid', async () => {
    component.donationForm.patchValue({
      bookTitle: 'Test Book',
      author: 'Test Author',
      condition: 'New',
      quantity: 1
    });

    expect(component.donationForm.valid).toBeTruthy();

    const submitBtn = fixture.debugElement.query(By.css('button[type="submit"]'));
    // We can call onSubmit directly if button click simulation is flaky with vitest/angular
    // submitBtn.nativeElement.click();
    component.onSubmit();
    fixture.detectChanges();

    // Allow async operations to complete
    await fixture.whenStable();

    expect(component.donations().length).toBe(1);
    expect(component.successMessage()).toContain('successfully');
  });
});
