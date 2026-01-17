## 2026-01-17 - Plaintext Password Storage & Lazy Migration
**Vulnerability:** Passwords were stored in plaintext in `localStorage`.
**Learning:** Legacy systems often require migration strategies rather than hard breaking changes. The "lazy migration" pattern (check hash -> fail -> check plaintext -> success -> re-hash & store) allows seamless security upgrades for active users.
**Prevention:** Always use hashing (SHA-256 or better) before storage. When upgrading auth systems, consider how to handle existing user credentials without forcing password resets if possible.
