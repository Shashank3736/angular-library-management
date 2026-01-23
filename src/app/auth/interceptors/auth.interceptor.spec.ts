import 'zone.js';
import 'zone.js/testing';
import { TestBed, getTestBed } from '@angular/core/testing';
import { HttpClient, HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';
import { Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { environment } from '../../../environments/environment';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Manual TestBed initialization for Vitest
if (!getTestBed().platform) {
    getTestBed().initTestEnvironment(
        BrowserDynamicTestingModule,
        platformBrowserDynamicTesting()
    );
}

describe('AuthInterceptor', () => {
    let httpTestingController: HttpTestingController;
    let httpClient: HttpClient;

    beforeEach(() => {
        // Mock localStorage
        const store: {[key: string]: string} = {};
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation((key: string) => store[key] || null);
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key: string, value: string) => store[key] = value);
        vi.spyOn(Storage.prototype, 'removeItem').mockImplementation((key: string) => delete store[key]);

        store['auth_token'] = 'fake-token';

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(withInterceptors([authInterceptor])),
                provideHttpClientTesting(),
                { provide: Router, useValue: { navigate: vi.fn() } }
            ]
        });

        httpTestingController = TestBed.inject(HttpTestingController);
        httpClient = TestBed.inject(HttpClient);
    });

    afterEach(() => {
        httpTestingController.verify();
        TestBed.resetTestingModule();
        vi.restoreAllMocks();
    });

    it('should add Authorization header to internal requests', () => {
        httpClient.get(`${environment.apiBaseUrl}/test`).subscribe();

        const req = httpTestingController.expectOne(`${environment.apiBaseUrl}/test`);
        expect(req.request.headers.has('Authorization')).toBeTruthy();
        expect(req.request.headers.get('Authorization')).toBe('Bearer fake-token');
        req.flush({});
    });

    it('should NOT add Authorization header to external requests', () => {
        httpClient.get('https://external-api.com/data').subscribe();

        const req = httpTestingController.expectOne('https://external-api.com/data');
        // This assertion will fail before the fix
        expect(req.request.headers.has('Authorization')).toBeFalsy();
        req.flush({});
    });
});
