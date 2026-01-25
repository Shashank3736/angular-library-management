import 'zone.js';
import 'zone.js/testing';
import { TestBed, getTestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { authInterceptor } from './auth.interceptor';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';
import { environment } from '../../../environments/environment';
import { Router } from '@angular/router';

describe('AuthInterceptor', () => {
  let httpMock: HttpTestingController;
  let httpClient: HttpClient;

  beforeEach(() => {
    // Initialize TestBed environment if not already initialized
    if (!getTestBed().platform) {
        getTestBed().initTestEnvironment(
            BrowserDynamicTestingModule,
            platformBrowserDynamicTesting()
        );
    }

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigate: vi.fn() } } // Mock Router
      ]
    });

    httpMock = TestBed.inject(HttpTestingController);
    httpClient = TestBed.inject(HttpClient);

    // Mock localStorage
    const store: Record<string, string> = {};

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation((key: string) => {
      return store[key] || null;
    });

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key: string, value: string) => {
      store[key] = value;
    });

    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation((key: string) => {
      delete store[key];
    });

    // Set a token
    store['auth_token'] = 'fake-token';
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('should add Authorization header to requests to apiBaseUrl', () => {
    const url = `${environment.apiBaseUrl}/api/v1/books`;

    httpClient.get(url).subscribe();

    const req = httpMock.expectOne(url);
    expect(req.request.headers.has('Authorization')).toBe(true);
    expect(req.request.headers.get('Authorization')).toBe('Bearer fake-token');
    req.flush({});
  });

  it('should NOT add Authorization header to requests to external domains', () => {
    const url = 'https://evil.com/data';

    httpClient.get(url).subscribe();

    const req = httpMock.expectOne(url);
    // This assertion should FAIL before the fix
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
