import type { AuthUser } from '../types';
import type { BackendAdapter, UnsubscribeFn } from './backend';
import { createInitialAvatarDataUrl } from './backend';

const TAB_AUTH_KEY = 'cacing_pencernaan_tab_auth_v3';

const AVATAR_COLORS = ['#2e7d32', '#1565c0', '#c62828', '#6a1b9a', '#ef6c00', '#00695c', '#ad1457'];

function pathsOverlap(a: string, b: string): boolean {
  const na = a.replace(/^\/+|\/+$/g, '');
  const nb = b.replace(/^\/+|\/+$/g, '');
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
  private eventSource: EventSource | null = null;

  constructor() {
    try {
      const saved = sessionStorage.getItem(TAB_AUTH_KEY);
      if (saved) {
        this.authUser = JSON.parse(saved) as AuthUser;
      }
    } catch {
      this.authUser = null;
    }

    this.connectSse();

    const handleUnload = () => {
      if (this.disconnectPaths.size === 0) return;
      for (const p of this.disconnectPaths) {
        navigator.sendBeacon(
          '/api/write',
          JSON.stringify({ path: p, value: null })
        );
      }
    };
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
  }

  private connectSse() {
    if (typeof EventSource === 'undefined') return;
    try {
      this.eventSource = new EventSource('/api/stream');
      this.eventSource.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data) as { path?: string; value?: unknown };
          if (!data || !data.path) return;
          for (const entry of this.listeners) {
            if (pathsOverlap(entry.path, data.path)) {
              this.read(entry.path).then((val) => entry.cb(val)).catch(() => {});
            }
          }
        } catch {
          // ignore
        }
      };
      this.eventSource.onerror = () => {
        setTimeout(() => {
          this.eventSource?.close();
          this.connectSse();
        }, 3000);
      };
    } catch {
      // ignore
    }
  }

  onAuthChange(cb: (user: AuthUser | null) => void): UnsubscribeFn {
    this.authListeners.add(cb);
    setTimeout(() => cb(this.authUser), 0);
    return () => {
      this.authListeners.delete(cb);
    };
  }

  async signInWithGoogle(demoOptions?: { name?: string; email?: string; roomCode?: string }): Promise<AuthUser> {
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
      if (!res.ok) return null;
      return (await res.json()) as T | null;
    } catch {
      return null;
    }
  }

  async write(path: string, value: unknown): Promise<void> {
    try {
      await fetch('/api/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path, value }),
      });
    } catch {
      // ignore
    }
  }

  async update(path: string, partial: Record<string, unknown>): Promise<void> {
    try {
      await fetch('/api/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path, partial }),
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
    const t0 = performance.now();
    try {
      await fetch('/api/read?path=session');
      return Math.round(performance.now() - t0);
    } catch {
      return 15;
    }
  }
}
