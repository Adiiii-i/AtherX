# AtherX

Client-side encrypted ephemeral chat using Web Crypto API (`AES-256-GCM`) and a stateless Node.js / Socket.IO relay.

## How It Works

1. **Client-Side Key Generation (`frontend/src/utils/crypto.js`)**: Room creators generate a 256-bit `AES-GCM` key in the browser and share it via the URL hash fragment (`#key=...`), which browsers do not send in HTTP requests.
2. **Per-Message Encryption**: Each message is encrypted locally with a fresh random 96-bit IV before transmission.
3. **Ephemeral Relay (`backend/`)**: The Express + Socket.IO server relays ciphertext blobs between at most 2 participants per room, enforces per-socket rate limits and payload bounds (`10 KB`), and stores only transient room state (in-memory TTL map or optional Redis) that is deleted on expiry or when all participants disconnect.

## Threat Model & Limitations

- **Implemented protections**:
  - Message plaintext and the AES-GCM key are never transmitted in WebSocket payloads or stored by the backend relay.
  - Rooms enforce a 2-participant cap, bounded ciphertext size, and automatic deletion when all peers leave or TTL expires.
  - CORS is restricted via `CORS_ORIGINS` / `FRONTEND_URL` (defaulting to `http://localhost:5173,http://localhost:3000`).
- **Assumptions & non-guarantees**:
  - **Server trust for frontend delivery**: As a web app, users trust the server hosting the frontend bundle not to serve modified JavaScript.
  - **Metadata visibility**: The relay server observes room IDs, IP addresses, connection timestamps, participant counts, and ciphertext lengths.
  - **No forward secrecy or identity verification**: All messages in a room share a static symmetric key from the URL hash without key rotation or out-of-band fingerprint verification.

## Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Running Tests

```bash
cd backend
npm test
```

## License

MIT License — see [LICENSE](LICENSE).
