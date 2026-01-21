## 2024-05-22 - JWT Token Leakage in Interceptor

**Vulnerability:** The `authInterceptor` was attaching the JWT `Authorization` header to ALL outgoing HTTP requests, including those to third-party domains (e.g., analytics, CDNs, external APIs).
**Learning:** Interceptors must verify the destination origin before attaching sensitive credentials. Blindly attaching tokens allows external services to harvest user credentials if the application makes any cross-origin requests.
**Prevention:** Always check `req.url.startsWith(apiBaseUrl)` or maintain an allowlist of domains before attaching auth tokens.
