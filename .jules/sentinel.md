## 2024-05-21 - Token Leakage in Angular Interceptors
**Vulnerability:** The `authInterceptor` was attaching the JWT `Authorization` header to *every* outgoing HTTP request, including those to external domains (e.g., potential analytics, CDNs, or malicious links if triggered).
**Learning:** Angular's `HttpInterceptorFn` intercepts all requests globally. If the application integrates with any third-party service, the user's authentication token is sent to them, leading to potential account takeover if that service is compromised or malicious.
**Prevention:** Strictly condition the injection of auth headers by checking if `req.url.startsWith(environment.apiBaseUrl)` to ensure credentials are only sent to the trusted backend.
