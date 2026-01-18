## 2026-01-18 - Lazy Password Hashing Migration
**Vulnerability:** Plaintext passwords stored in localStorage.
**Learning:** Migrating existing plaintext passwords to hashes in a client-side only app (using localStorage) requires a "lazy migration" strategy since we cannot bulk-hash without the user's plaintext password input.
**Prevention:** Always implement hashing from day one. If migration is needed, check for plaintext match on login, then upgrade to hash seamlessly.
