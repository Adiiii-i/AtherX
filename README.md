# AtherX

Client-side encrypted ephemeral chat using browser Web Crypto (`AES-256-GCM`) and a Node.js / Socket.IO relay.

Keys are generated in `frontend/src/utils/crypto.js` and shared in the URL hash fragment (`#key=...`), which browsers do not transmit in HTTP requests. The backend (`backend/`) relays encrypted blobs between up to two participants per room and drops room state on disconnect or TTL expiry.

### What Is and Isn't Protected

- The relay never receives plaintext messages or the AES-GCM key.
- The relay still observes room codes, connection timing, ciphertext sizes, and IP addresses (used for rate limiting), and users trust the host serving the frontend JavaScript. No out-of-band key verification or key rotation is implemented.

### Local Dev & Tests

```bash
# Backend
cd backend && npm install && npm test && npm run dev

# Frontend
cd frontend && npm install && npm run dev
```
