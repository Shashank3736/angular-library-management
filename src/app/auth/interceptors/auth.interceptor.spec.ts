import 'zone.js';
import 'zone.js/testing';
import { TestBed, getTestBed } from '@angular/core/testing';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { Router } from '@angular/router';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { authInterceptor } from './auth.interceptor';
import { environment } from '../../../environments/environment';

// Initialize the Angular testing environment if not already initialized
const testBed = getTestBed();
if (!testBed.platform) {
  testBed.initTestEnvironment(
    BrowserDynamicTestingModule,
    platformBrowserDynamicTesting()
  );
}

describe('AuthInterceptor', () => {
  let client: HttpClient;
  let httpTestingController: HttpTestingController;
  const mockToken = 'test-jwt-token';

  beforeEach(() => {
    // Mock Router
    const routerMock = {
      navigate: vi.fn()
    };

    // Mock localStorage
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation((key) => {
      if (key === 'auth_token') return mockToken;
      return null;
    });

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerMock }
      ]
    });

    client = TestBed.inject(HttpClient);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('should add Authorization header for API requests', () => {
    const url = `${environment.apiBaseUrl}/some/api`;

    client.get(url).subscribe();

    const req = httpTestingController.expectOne(url);
    expect(req.request.headers.has('Authorization')).toBeTruthy();
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${mockToken}`);
    req.flush({});
  });

  it('should NOT add Authorization header for external requests', () => {
    const url = 'https://evil.com/api/data';

    client.get(url).subscribe();

    const req = httpTestingController.expectOne(url);

    // This assertion should fail before the fix, and pass after
    // Using toBeFalsy() as per memory instructions
    expect(req.request.headers.has('Authorization')).toBeFalsy();

    req.flush({});
  });
});
