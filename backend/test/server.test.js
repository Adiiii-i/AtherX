import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server.js';
import store from '../store.js';

function requestJson(port, method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: {
          ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}),
          ...headers,
        },
      },
      (res) => {
        let chunks = '';
        res.on('data', (c) => (chunks += c));
        res.on('end', () => {
          let parsed = chunks;
          try {
            parsed = JSON.parse(chunks);
          } catch {
            // keep text
          }
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

test('AtherX HTTP room API, validation, CORS, and Socket.IO malformed-payload resilience', async (t) => {
  const { httpServer, io } = createApp();
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const { port } = httpServer.address();

  t.after(async () => {
    io.close();
    await new Promise((resolve) => httpServer.close(resolve));
  });

  // 1. Health endpoint
  const health = await requestJson(port, 'GET', '/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.status, 'ok');

  // 2. Disallowed CORS origin does not get Access-Control-Allow-Origin reflected
  const blockedCors = await requestJson(port, 'GET', '/health', null, {
    Origin: 'https://evil.example',
  });
  assert.equal(blockedCors.headers['access-control-allow-origin'], undefined);

  // 3. Allowed CORS origin gets allowed without credentials
  const allowedCors = await requestJson(port, 'GET', '/health', null, {
    Origin: 'http://localhost:5173',
  });
  assert.equal(allowedCors.headers['access-control-allow-origin'], 'http://localhost:5173');
  assert.equal(allowedCors.headers['access-control-allow-credentials'], undefined);

  // 4. Reject invalid room ID format
  const invalidRoom = await requestJson(port, 'GET', '/api/room/bad-id!');
  assert.equal(invalidRoom.status, 400);

  // 5. Create room & verify existence
  const created = await requestJson(port, 'POST', '/api/room', { ttl: 300 });
  assert.equal(created.status, 200);
  assert.match(created.body.roomId, /^[0-9A-Z]{3}-[0-9A-Z]{3}$/);
  assert.equal(created.body.ttl, 300);

  const fetched = await requestJson(port, 'GET', `/api/room/${created.body.roomId}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.exists, true);

  // 6. Connect via Engine.IO/Socket.IO WebSocket (EIO=4) and send malformed payloads
  const ws = new WebSocket(`ws://127.0.0.1:${port}/socket.io/?EIO=4&transport=websocket`);
  await new Promise((resolve, reject) => {
    ws.addEventListener('error', reject);
    ws.addEventListener('message', (ev) => {
      const msg = String(ev.data);
      if (msg.startsWith('0')) {
        ws.send('40');
      } else if (msg.startsWith('40')) {
        resolve();
      }
    });
  });

  const joinAck = await new Promise((resolve) => {
    const onMsg = (ev) => {
      const msg = String(ev.data);
      if (msg.startsWith('430')) {
        ws.removeEventListener('message', onMsg);
        resolve(JSON.parse(msg.slice(3)));
      }
    };
    ws.addEventListener('message', onMsg);
    ws.send(`420["join-room","${created.body.roomId}"]`);
  });
  assert.equal(joinAck[0].success, true);
  assert.equal(joinAck[0].userCount, 1);

  // Malformed payloads must not crash the Node relay
  ws.send('42["chat-message",null]');
  ws.send('42["chat-message",{"encrypted":12345,"iv":null}]');
  ws.send('42["message-seen",{"bad":true}]');

  const afterMalformed = await requestJson(port, 'GET', '/health');
  assert.equal(afterMalformed.status, 200);

  ws.close();
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(await store.roomExists(created.body.roomId), false);
});
