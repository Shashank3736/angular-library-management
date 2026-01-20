## 2026-01-20 - [CRITICAL] Plaintext Password Storage in LocalStorage
**Vulnerability:** User passwords were stored in plaintext in `localStorage`, accessible to any script running on the page (XSS risk).
**Learning:** Mock implementations often ignore security, but they set a dangerous precedent and can leak into production mental models. Lazy migration is a powerful pattern to fix data security issues without forcing password resets.
**Prevention:** Enforce hashing at the service boundary immediately, even for mock data. Treat `localStorage` as public information.
