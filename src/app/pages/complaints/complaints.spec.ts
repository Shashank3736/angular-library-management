import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';
import { Complaints } from './complaints';
import { ReactiveFormsModule } from '@angular/forms';
import { ComplaintsApiService } from './api';
import { of } from 'rxjs';
import { Complaint } from './models';

// Mock Service
class MockComplaintsApiService {
  static getComplaints() {
    return of([]);
  }
  static createComplaint(data: any) {
    return of({ id: 'C123', ...data, status: 'Open', createdAt: new Date().toISOString() });
  }
  static updateComplaint(id: string, data: any) {
    return of({ id, ...data, status: 'Open', createdAt: new Date().toISOString() });
  }
}

describe('Complaints Component', () => {
  let component: Complaints;
  let fixture: ComponentFixture<Complaints>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Complaints, ReactiveFormsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(Complaints);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize form with empty values', () => {
    component.openForm();
    expect(component.complaintForm.value).toEqual({
      category: '',
      membershipId: '',
      title: '',
      description: '',
      contactPreference: ''
    });
  });

  it('should be invalid when empty', () => {
    component.openForm();
    expect(component.complaintForm.valid).toBeFalsy();
  });

  it('should validate membershipId pattern', () => {
    component.openForm();
    const control = component.complaintForm.get('membershipId');
    control?.setValue('123'); // Too short
    expect(control?.valid).toBeFalsy();

    control?.setValue('invalid@id'); // Special characters
    expect(control?.valid).toBeFalsy();

    control?.setValue('MEM123'); // Valid
    expect(control?.valid).toBeTruthy();
  });

  it('should validate title length', () => {
    component.openForm();
    const control = component.complaintForm.get('title');
    control?.setValue('Short'); // Too short
    expect(control?.valid).toBeFalsy();

    control?.setValue('This is a valid title for the complaint');
    expect(control?.valid).toBeTruthy();
  });

  it('should validate description length', () => {
    component.openForm();
    const control = component.complaintForm.get('description');
    control?.setValue('Short desc'); // Too short
    expect(control?.valid).toBeFalsy();

    control?.setValue('This is a valid description that is long enough to pass the validation check.');
    expect(control?.valid).toBeTruthy();
  });

  it('should enable submit button when form is valid', () => {
    component.openForm();
    component.complaintForm.setValue({
      category: 'Service',
      membershipId: 'MEM123',
      title: 'Valid Title Here',
      description: 'Valid Description Here that is long enough',
      contactPreference: 'Email'
    });
    expect(component.complaintForm.valid).toBeTruthy();
  });

  it('should reset form on reset button click', () => {
    component.openForm();
    component.complaintForm.setValue({
      category: 'Service',
      membershipId: 'MEM123',
      title: 'Valid Title Here',
      description: 'Valid Description Here that is long enough',
      contactPreference: 'Email'
    });

    component.onReset();
    expect(component.complaintForm.value).toEqual({
      category: '',
      membershipId: '',
      title: '',
      description: '',
      contactPreference: ''
    });
  });
});
