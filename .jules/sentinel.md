## 2025-02-21 - [HIGH] Fix JWT leakage in auth interceptor
**Vulnerability:** The authentication interceptor was attaching the JWT `Authorization` header to *all* outgoing HTTP requests, including those to external domains. This could lead to token leakage if the application makes requests to third-party services.
**Learning:** `HttpInterceptor` in Angular intercepts everything globally. Without explicit filtering, sensitive headers can be broadcast to untrusted destinations.
**Prevention:** Always verify `req.url` against a whitelist of trusted domains (like `environment.apiBaseUrl` or relative paths) before attaching authentication tokens.
