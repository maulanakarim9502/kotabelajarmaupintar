import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-memory authoritative database for multi-device sync on Vercel/Cloud Run
const dbStore: Record<string, unknown> = {
  config: {
    settings: {
      minMisi: 0,
      speed: 7,
      roundSeconds: 45,
      arenaMode: 'auto',
      quizOn: true,
      quizSeconds: 6,
      difficulty: 'campuran',
      fullName: false,
      roomCode: 'NUTRISI8',
    },
    passwordHashes: {
      webGuru: 'b824f2318dda04d18fccb6bd96764bbb962f851bc92e06bbfa4cc199098cbead',
      ruangGuru: 'b824f2318dda04d18fccb6bd96764bbb962f851bc92e06bbfa4cc199098cbead',
    },
  },
  session: {
    status: 'lobby_open', // Selalu terbuka 24/7 untuk siswa tanpa menunggu persetujuan guru
    round: 0,
    startedAt: 0,
    hostUid: '',
  },
  players: {},
  'city/presence': {},
  lobby: {},
  rooms: {
    current: {
      snakes: {},
      apples: {},
      meta: null,
    },
  },
};

const sseClients = new Set<import('express').Response>();

function broadcastSse(path: string, value: unknown) {
  const payload = JSON.stringify({ path, value });
  for (const client of sseClients) {
    try {
      client.write(`data: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

function getAtPath(root: Record<string, unknown>, path: string): unknown {
  const parts = path.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  let cur: unknown = root;
  for (const p of parts) {
    if (cur === null || typeof cur !== 'object') return null;
    cur = (cur as Record<string, unknown>)[p];
    if (cur === undefined) return null;
  }
  return cur === undefined ? null : JSON.parse(JSON.stringify(cur));
}

function setAtPath(root: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (parts.length === 0) return;
  let cur = root;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (!cur[key] || typeof cur[key] !== 'object') {
      cur[key] = {};
    }
    cur = cur[key] as Record<string, unknown>;
  }
  const last = parts[parts.length - 1];
  if (value === null || value === undefined) {
    delete cur[last];
  } else {
    cur[last] = JSON.parse(JSON.stringify(value));
  }
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;
  const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--production') || fs.existsSync(path.resolve(__dirname, 'dist'));

  app.use(express.json());

  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  app.get('/api/read', (req, res) => {
    const p = (req.query.path as string) || '';
    res.json(getAtPath(dbStore, p));
  });

  app.post('/api/write', (req, res) => {
    const { path: p, value } = req.body || {};
    if (typeof p !== 'string') {
      res.status(400).json({ error: 'Invalid path' });
      return;
    }
    setAtPath(dbStore, p, value);
    broadcastSse(p, value);
    res.json({ success: true });
  });

  app.post('/api/update', (req, res) => {
    const { path: p, partial } = req.body || {};
    if (typeof p !== 'string' || !partial || typeof partial !== 'object') {
      res.status(400).json({ error: 'Invalid payload' });
      return;
    }
    const existing = getAtPath(dbStore, p);
    const base = existing && typeof existing === 'object' && !Array.isArray(existing) ? (existing as Record<string, unknown>) : {};
    for (const [k, v] of Object.entries(partial)) {
      if (v === null || v === undefined) {
        delete base[k];
      } else {
        base[k] = JSON.parse(JSON.stringify(v));
      }
    }
    setAtPath(dbStore, p, base);
    broadcastSse(p, base);
    res.json({ success: true });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) return;
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else {
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) return;
        res.send('App not built yet. Run npm run build.');
      });
    }
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
