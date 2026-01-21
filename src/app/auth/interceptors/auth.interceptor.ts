import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

const AUTH_TOKEN_KEY = 'auth_token';

/**
 * Authentication HTTP Interceptor
 * - Injects JWT token into Authorization header for authenticated requests
 * - Skips auth header for login/signup endpoints
 * - Handles 401 responses (auto-logout on unauthorized)
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const router = inject(Router);

    // Skip adding authorization header for auth endpoints
    const isAuthEndpoint = req.url.includes('/auth/login') || req.url.includes('/auth/signup');

    if (!isAuthEndpoint) {
        // Get token from localStorage
        const token = localStorage.getItem(AUTH_TOKEN_KEY);

        // Ensure strictly checking against the base URL, preventing prefix attacks
        const apiBase = environment.apiBaseUrl.endsWith('/')
            ? environment.apiBaseUrl
            : environment.apiBaseUrl + '/';
        const isApiRequest = req.url.startsWith(apiBase) || req.url === environment.apiBaseUrl;

        if (token && isApiRequest) {
            // Clone request and add authorization header
            req = req.clone({
                setHeaders: {
                    Authorization: `Bearer ${token}`
                }
            });
        }
    }

    // Handle responses and errors
    return next(req).pipe(
        catchError((error: HttpErrorResponse) => {
            // Handle 401 Unauthorized - auto logout
            if (error.status === 401) {
                localStorage.removeItem(AUTH_TOKEN_KEY);
                localStorage.removeItem('current_user');
                router.navigate(['/login']);
            }

            return throwError(() => error);
        })
    );
};
