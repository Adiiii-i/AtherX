import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { pathToFileURL } from 'url';
import apiRoutes from './routes/api.js';
import setupSockets from './sockets/index.js';
import store from './store.js';

const DEFAULT_ORIGINS = ['http://localhost:5173', 'http://localhost:3000'];

function parseAllowedOrigins() {
  const raw = process.env.CORS_ORIGINS || process.env.FRONTEND_URL;
  if (!raw) return DEFAULT_ORIGINS;
  return raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

export function createApp() {
  const app = express();
  const httpServer = createServer(app);
  const allowedOrigins = parseAllowedOrigins();

  const corsOptions = {
    origin(origin, cb) {
      // Allow non-browser clients (no Origin header) or explicitly listed origins
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
    optionsSuccessStatus: 200,
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  const io = new Server(httpServer, {
    cors: corsOptions,
    maxHttpBufferSize: 1e5, // 100 KB max WebSocket payload
  });

  app.use(express.json({ limit: '10kb' }));
  app.set('trust proxy', 1);

  app.use('/api', apiRoutes);
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  setupSockets(io);
  return { app, httpServer, io };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const { httpServer } = createApp();
  const PORT = process.env.PORT || 3001;
  store.connect().then(() => {
    httpServer.listen(PORT, () => {
      console.log(`AtherX relay server running on port ${PORT}`);
    });
  });
}
