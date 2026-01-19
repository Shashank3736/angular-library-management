// import 'zone.js';
// import 'zone.js/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ForgotPassword } from './forgot-password';
import { AuthService } from '../auth.service';
import { ActivatedRoute, Router, UrlTree } from '@angular/router';
import { By } from '@angular/platform-browser';
import { of, Subject } from 'rxjs';

describe('ForgotPassword', () => {
  let component: ForgotPassword;
  let fixture: ComponentFixture<ForgotPassword>;
  let authServiceSpy: any;
  let routerSpy: any;
  let eventsSubject: Subject<any>;

  beforeEach(async () => {
    authServiceSpy = {
        getUserSecurityQuestion: vi.fn(),
        verifySecretAnswer: vi.fn(),
        resetPassword: vi.fn()
    };

    eventsSubject = new Subject<any>();

    // RouterLink directive uses createUrlTree, serializeUrl, and url.
    // It also subscribes to router.events
    routerSpy = {
        navigate: vi.fn(),
        createUrlTree: vi.fn().mockReturnValue({} as UrlTree),
        serializeUrl: vi.fn().mockReturnValue(''),
        url: '/',
        events: eventsSubject.asObservable()
    };

    await TestBed.configureTestingModule({
      imports: [ForgotPassword],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy },
        { provide: ActivatedRoute, useValue: {} }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ForgotPassword);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start at step 1', () => {
    const emailInput = fixture.debugElement.query(By.css('input[type="email"]'));
    expect(emailInput).toBeTruthy();
  });

  it('should validate email format', () => {
      const emailControl = (component as any).emailForm.controls.email;
      emailControl.setValue('invalid-email');
      expect(emailControl.valid).toBeFalsy();

      emailControl.setValue('valid@example.com');
      expect(emailControl.valid).toBeTruthy();
  });

  it('should move to step 2 on valid email submission', async () => {
    vi.useFakeTimers();

    authServiceSpy.getUserSecurityQuestion.mockReturnValue({ success: true, question: 'Pet name?' });

    const emailControl = (component as any).emailForm.controls.email;
    emailControl.setValue('test@example.com');

    (component as any).onEmailSubmit();

    await vi.advanceTimersByTimeAsync(800);
    fixture.detectChanges();

    expect(authServiceSpy.getUserSecurityQuestion).toHaveBeenCalledWith('test@example.com');

    const questionText = fixture.debugElement.query(By.css('.question-text'));
    expect(questionText).toBeTruthy();
    expect(questionText.nativeElement.textContent).toContain('Pet name?');

    vi.useRealTimers();
  });

  it('should show error on invalid email submission', async () => {
    vi.useFakeTimers();

    authServiceSpy.getUserSecurityQuestion.mockReturnValue({ success: false, error: 'User not found' });

    const emailControl = (component as any).emailForm.controls.email;
    emailControl.setValue('unknown@example.com');

    (component as any).onEmailSubmit();

    await vi.advanceTimersByTimeAsync(800);
    fixture.detectChanges();

    const alert = fixture.debugElement.query(By.css('app-alert[type="error"]'));
    expect(alert).toBeTruthy();

    vi.useRealTimers();
  });
});
