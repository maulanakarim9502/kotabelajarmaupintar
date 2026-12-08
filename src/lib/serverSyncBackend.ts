import type { AuthUser } from '../types';
import type { BackendAdapter, UnsubscribeFn } from './backend';
import { createInitialAvatarDataUrl } from './backend';

const DB_STORAGE_KEY = 'cacing_pencernaan_demo_db_v3';
const TAB_AUTH_KEY = 'cacing_pencernaan_tab_auth_v3';
const CHANNEL_NAME = 'cacing_pencernaan_sync_v3';

const AVATAR_COLORS = ['#2e7d32', '#1565c0', '#c62828', '#6a1b9a', '#ef6c00', '#00695c', '#ad1457'];

function splitPath(path: string): string[] {
  return path.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
}

function getAtPath(root: Record<string, unknown>, path: string): unknown {
  const parts = splitPath(path);
  let cur: unknown = root;
  for (const part of parts) {
    if (cur === null || typeof cur !== 'object') return null;
    cur = (cur as Record<string, unknown>)[part];
    if (cur === undefined) return null;
  }
  return cur === undefined ? null : JSON.parse(JSON.stringify(cur));
}

function setAtPath(root: Record<string, unknown>, path: string, value: unknown): void {
  const parts = splitPath(path);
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

function pathsOverlap(a: string, b: string): boolean {
  const na = splitPath(a).join('/');
  const nb = splitPath(b).join('/');
  if (!na || !nb) return true;
  return na === nb || na.startsWith(nb + '/') || nb.startsWith(na + '/');
}

export class ServerSyncBackend implements BackendAdapter {
  readonly mode = 'demo' as const;
  readonly isConfigured = false;

  private authUser: AuthUser | null = null;
  private authListeners = new Set<(u: AuthUser | null) => void>();
  private listeners = new Set<{ path: string; cb: (val: unknown) => void }>();
  private disconnectPaths = new Set<string>();
  private channel: BroadcastChannel | null = null;
  private tabId = `tab_${Math.random().toString(36).slice(2, 10)}`;

  constructor() {
    try {
      const saved = sessionStorage.getItem(TAB_AUTH_KEY);
      if (saved) {
        this.authUser = JSON.parse(saved) as AuthUser;
      }
    } catch {
      this.authUser = null;
    }

    const db = this.loadDb();
    if (!db['session'] || (db['session'] as any)?.status === 'idle') {
      setAtPath(db, 'session', { status: 'lobby_open', round: 0, startedAt: 0, hostUid: '' });
      this.saveDb(db);
    }

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (ev) => {
          const data = ev.data as { sender?: string; path?: string } | null;
          if (!data || data.sender === this.tabId) return;
          this.notifyPath(data.path || '');
        };
      } catch {
        this.channel = null;
      }
    }

    window.addEventListener('storage', (ev) => {
      if (ev.key === DB_STORAGE_KEY) {
        this.notifyPath('');
      }
    });

    const handleUnload = () => {
      if (this.disconnectPaths.size === 0) return;
      const db = this.loadDb();
      for (const p of this.disconnectPaths) {
        setAtPath(db, p, null);
      }
      this.saveDb(db);
    };
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
  }

  private loadDb(): Record<string, unknown> {
    try {
      const raw = localStorage.getItem(DB_STORAGE_KEY);
      if (!raw) {
        return {
          session: { status: 'lobby_open', round: 0, startedAt: 0, hostUid: '' },
          config: { settings: { minMisi: 0, roomCode: 'NUTRISI8' } },
        };
      }
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (!parsed['session'] || (parsed['session'] as any)?.status === 'idle') {
        parsed['session'] = { status: 'lobby_open', round: 0, startedAt: 0, hostUid: '' };
      }
      return parsed;
    } catch {
      return {
        session: { status: 'lobby_open', round: 0, startedAt: 0, hostUid: '' },
      };
    }
  }

  private saveDb(db: Record<string, unknown>): void {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore
    }
  }

  private broadcast(path: string): void {
    try {
      this.channel?.postMessage({ sender: this.tabId, path });
    } catch {
      // ignore
    }
  }

  private notifyPath(changedPath: string): void {
    const db = this.loadDb();
    for (const entry of this.listeners) {
      if (!changedPath || pathsOverlap(entry.path, changedPath)) {
        try {
          let val = getAtPath(db, entry.path);
          if (entry.path === 'session' && (!val || (val as any).status === 'idle')) {
            val = { status: 'lobby_open', round: 0, startedAt: 0, hostUid: '' };
          }
          entry.cb(val);
        } catch {
          // ignore
        }
      }
    }
  }

  onAuthChange(cb: (user: AuthUser | null) => void): UnsubscribeFn {
    this.authListeners.add(cb);
    setTimeout(() => cb(this.authUser), 0);
    return () => {
      this.authListeners.delete(cb);
    };
  }

  async signInWithGoogle(demoOptions?: { name?: string; email?: string }): Promise<AuthUser> {
    const cleanName = (demoOptions?.name || '').trim() || `Pemain ${Math.floor(100 + Math.random() * 900)}`;
    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.+|\.+$/g, '') || 'pemain';
    const cleanEmail = (demoOptions?.email || '').trim().toLowerCase() || `${slug}@demo.maupintar.id`;
    const uid = `demo_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`;
    const colorIdx = uid.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % AVATAR_COLORS.length;
    const sessionToken = `tok_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const user: AuthUser = {
      uid,
      name: cleanName,
      email: cleanEmail,
      photo: createInitialAvatarDataUrl(cleanName, AVATAR_COLORS[colorIdx]),
      sessionToken,
    };

    this.authUser = user;
    try {
      sessionStorage.setItem(TAB_AUTH_KEY, JSON.stringify(user));
    } catch {
      // ignore
    }
    for (const cb of this.authListeners) cb(user);
    return user;
  }

  async signOut(): Promise<void> {
    for (const p of this.disconnectPaths) {
      await this.remove(p).catch(() => {});
    }
    this.disconnectPaths.clear();

    this.authUser = null;
    try {
      sessionStorage.removeItem(TAB_AUTH_KEY);
    } catch {
      // ignore
    }
    for (const cb of this.authListeners) cb(null);
  }

  getCurrentUser(): AuthUser | null {
    return this.authUser;
  }

  async read<T = unknown>(path: string): Promise<T | null> {
    try {
      const res = await fetch(`/api/read?path=${encodeURIComponent(path)}`);
      if (res.ok) {
        const val = await res.json();
        if (path === 'session' && (!val || (val as any).status === 'idle')) {
          return { status: 'lobby_open', round: 0, startedAt: 0, hostUid: '' } as unknown as T;
        }
        if (val !== null && val !== undefined) return val as T;
      }
    } catch {
      // fallback
    }
    const db = this.loadDb();
    let val = getAtPath(db, path);
    if (path === 'session' && (!val || (val as any).status === 'idle')) {
      val = { status: 'lobby_open', round: 0, startedAt: 0, hostUid: '' };
    }
    return val as T | null;
  }

  async write(path: string, value: unknown): Promise<void> {
    const db = this.loadDb();
    let valToStore = value;
    if (path === 'session' && value && typeof value === 'object' && (value as any).status === 'idle') {
      valToStore = { ...(value as any), status: 'lobby_open' };
    }
    setAtPath(db, path, valToStore);
    this.saveDb(db);
    this.notifyPath(path);
    this.broadcast(path);
    try {
      await fetch('/api/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path, value: valToStore }),
      });
    } catch {
      // ignore
    }
  }

  async update(path: string, partial: Record<string, unknown>): Promise<void> {
    const db = this.loadDb();
    const existing = getAtPath(db, path);
    const base = existing && typeof existing === 'object' && !Array.isArray(existing) ? (existing as Record<string, unknown>) : {};
    let partToStore = { ...partial };
    if (path === 'session' && partToStore.status === 'idle') {
      partToStore.status = 'lobby_open';
    }
    for (const [k, v] of Object.entries(partToStore)) {
      if (v === null || v === undefined) {
        delete base[k];
      } else {
        base[k] = JSON.parse(JSON.stringify(v));
      }
    }
    setAtPath(db, path, base);
    this.saveDb(db);
    this.notifyPath(path);
    this.broadcast(path);
    try {
      await fetch('/api/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path, partial: partToStore }),
      });
    } catch {
      // ignore
    }
  }

  async remove(path: string): Promise<void> {
    await this.write(path, null);
  }

  subscribe<T = unknown>(path: string, cb: (data: T | null) => void): UnsubscribeFn {
    const entry = { path, cb: cb as (val: unknown) => void };
    this.listeners.add(entry);
    this.read<T>(path).then((val) => cb(val)).catch(() => cb(null));
    return () => {
      this.listeners.delete(entry);
    };
  }

  onDisconnectRemove(path: string): UnsubscribeFn {
    this.disconnectPaths.add(path);
    return () => {
      this.disconnectPaths.delete(path);
    };
  }

  async measurePing(): Promise<number> {
    return 12 + Math.floor(Math.random() * 12);
  }
}
