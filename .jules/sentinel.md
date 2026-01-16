# Sentinel's Journal

## 2026-01-16 - Plaintext Passwords in Mock Backend
**Vulnerability:** User passwords were stored in plaintext in `localStorage`.
**Learning:** The mock backend implementation in `AuthService` prioritized simplicity over security, treating `localStorage` as a trusted database without encryption or hashing. This mimics a common mistake in early-stage prototypes that can leak into production mental models.
**Prevention:** Always treat client-side storage as public. Hash passwords using Web Crypto API (SHA-256 or better) before ANY storage or transmission, even in mock/demo environments. Use asynchronous auth methods from the start to accommodate crypto operations.
