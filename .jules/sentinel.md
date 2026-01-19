# Sentinel Journal

## 2024-05-22 - Plaintext Password Storage
**Vulnerability:** User passwords were stored in `localStorage` in plaintext.
**Learning:** Even in client-side only applications or prototypes, sensitive data like passwords must never be stored in plaintext. This facilitates credential reuse attacks if the storage is compromised (e.g., via XSS).
**Prevention:** Always hash passwords before storage, even in mock environments. Use `window.crypto.subtle` for secure hashing in the browser.
