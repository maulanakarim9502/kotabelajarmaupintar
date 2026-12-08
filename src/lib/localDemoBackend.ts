import type { AuthUser } from '../types';
import type { BackendAdapter, UnsubscribeFn } from './backend';
import { createInitialAvatarDataUrl } from './backend';

const DB_STORAGE_KEY = 'cacing_pencernaan_demo_db_v2';
const TAB_AUTH_KEY = 'cacing_pencernaan_tab_auth_v2';
const CHANNEL_NAME = 'cacing_pencernaan_sync_v2';

type ListenerEntry = {
  path: string;
  cb: (val: unknown) => void;
};

function splitPath(path: string): string[] {
  return path
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean);
}

function getAtPath(root: Record<string, unknown>, path: string): unknown {
  const parts = splitPath(path);
  let cur: unknown = root;
  for (const part of parts) {
    if (cur === null || typeof cur !== 'object') return null;
    cur = (cur as Record<string, unknown>)[part];
    if (cur === undefined) return null;
  }
  return cur === undefined ? null : structuredCloneSafe(cur);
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
    cur[last] = structuredCloneSafe(value);
  }
}

function structuredCloneSafe<T>(val: T): T {
  if (val === null || val === undefined) return val;
  try {
    return JSON.parse(JSON.stringify(val)) as T;
  } catch {
    return val;
  }
}

function pathsOverlap(a: string, b: string): boolean {
  const na = splitPath(a).join('/');
  const nb = splitPath(b).join('/');
  if (!na || !nb) return true;
  return na === nb || na.startsWith(nb + '/') || nb.startsWith(na + '/');
}

const AVATAR_COLORS = ['#2e7d32', '#1565c0', '#c62828', '#6a1b9a', '#ef6c00', '#00695c', '#ad1457'];

export class LocalDemoBackend implements BackendAdapter {
  readonly mode = 'demo' as const;
  readonly isConfigured = false;

  private authUser: AuthUser | null = null;
  private authListeners = new Set<(u: AuthUser | null) => void>();
  private listeners = new Set<ListenerEntry>();
  private disconnectPaths = new Set<string>();
  private channel: BroadcastChannel | null = null;
  private tabId = `tab_${Math.random().toString(36).slice(2, 10)}`;

  constructor() {
    // Restore per-tab demo user so multiple browser tabs can be different players!
    try {
      const saved = sessionStorage.getItem(TAB_AUTH_KEY);
      if (saved) {
        this.authUser = JSON.parse(saved) as AuthUser;
      }
    } catch {
      this.authUser = null;
    }

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (ev: MessageEvent) => {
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
      const removed: string[] = [];
      for (const p of this.disconnectPaths) {
        setAtPath(db, p, null);
        removed.push(p);
      }
      this.saveDb(db);
      for (const p of removed) {
        this.broadcast(p);
      }
    };
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
  }

  private loadDb(): Record<string, unknown> {
    try {
      const raw = localStorage.getItem(DB_STORAGE_KEY);
      if (!raw) return {};
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {};
    }
  }

  private saveDb(db: Record<string, unknown>): void {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      console.warn('localStorage penuh di Mode Demo Lokal:', err);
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
          entry.cb(getAtPath(db, entry.path));
        } catch (err) {
          console.error('Demo listener error:', err);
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
    // Deterministic UID by email so re-login restores progress & single-device test works!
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
    const db = this.loadDb();
    for (const p of this.disconnectPaths) {
      setAtPath(db, p, null);
      this.broadcast(p);
    }
    this.saveDb(db);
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
    const db = this.loadDb();
    return getAtPath(db, path) as T | null;
  }

  async write(path: string, value: unknown): Promise<void> {
    const db = this.loadDb();
    setAtPath(db, path, value);
    this.saveDb(db);
    this.notifyPath(path);
    this.broadcast(path);
  }

  async update(path: string, partial: Record<string, unknown>): Promise<void> {
    const db = this.loadDb();
    const existing = getAtPath(db, path);
    const base =
      existing && typeof existing === 'object' && !Array.isArray(existing)
        ? (existing as Record<string, unknown>)
        : {};
    for (const [k, v] of Object.entries(partial)) {
      if (v === null || v === undefined) {
        delete base[k];
      } else {
        base[k] = structuredCloneSafe(v);
      }
    }
    setAtPath(db, path, base);
    this.saveDb(db);
    this.notifyPath(path);
    this.broadcast(path);
  }

  async remove(path: string): Promise<void> {
    await this.write(path, null);
  }

  subscribe<T = unknown>(path: string, cb: (data: T | null) => void): UnsubscribeFn {
    const entry: ListenerEntry = {
      path,
      cb: cb as (val: unknown) => void,
    };
    this.listeners.add(entry);
    const db = this.loadDb();
    setTimeout(() => {
      if (this.listeners.has(entry)) {
        entry.cb(getAtPath(db, path));
      }
    }, 0);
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
    return 12 + Math.floor(Math.random() * 14);
  }
}
