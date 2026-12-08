import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut as fbSignOut,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  getDatabase,
  ref,
  get,
  set,
  update as fbUpdate,
  remove as fbRemove,
  onValue,
  onDisconnect,
  type Database,
} from 'firebase/database';
import type { AuthUser } from '../types';
import type { BackendAdapter, UnsubscribeFn } from './backend';
import { createInitialAvatarDataUrl } from './backend';

function getFirebaseEnvConfig() {
  return {
    apiKey: (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim() || '',
    authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim() || '',
    databaseURL: (import.meta.env.VITE_FIREBASE_DATABASE_URL as string | undefined)?.trim() || '',
    projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim() || '',
    storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined)?.trim() || '',
    messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined)?.trim() || '',
    appId: (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined)?.trim() || '',
  };
}

export function isFirebaseConfigured(): boolean {
  const cfg = getFirebaseEnvConfig();
  return Boolean(cfg.apiKey && cfg.authDomain && cfg.databaseURL && cfg.projectId && cfg.appId);
}

const SESSION_TOKEN_KEY = 'cp_fb_session_token';

function getOrCreateTabSessionToken(): string {
  try {
    let tok = sessionStorage.getItem(SESSION_TOKEN_KEY);
    if (!tok) {
      tok = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem(SESSION_TOKEN_KEY, tok);
    }
    return tok;
  } catch {
    return `fb_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }
}

function mapFirebaseUser(user: User): AuthUser {
  const name = user.displayName || user.email?.split('@')[0] || 'Pemain';
  return {
    uid: user.uid,
    name,
    email: (user.email || '').toLowerCase(),
    photo: user.photoURL || createInitialAvatarDataUrl(name),
    sessionToken: getOrCreateTabSessionToken(),
  };
}

export function formatFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'domain-kamu.vercel.app';
  switch (code) {
    case 'auth/unauthorized-domain':
      return `Domain "${host}" belum diizinkan di Firebase. Tambahkan di Firebase Console > Authentication > Settings > Authorized domains.`;
    case 'auth/popup-closed-by-user':
      return 'Jendela login Google ditutup sebelum selesai. Silakan coba lagi.';
    case 'auth/cancelled-popup-request':
      return 'Permintaan login sebelumnya dibatalkan. Silakan klik tombol Masuk lagi.';
    case 'auth/popup-blocked':
      return 'Popup diblokir browser. Mengalihkan ke mode halaman penuh...';
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah. Periksa jaringan lalu coba lagi.';
    case 'auth/operation-not-allowed':
      return 'Login Google belum diaktifkan di Firebase Console > Authentication > Sign-in method.';
    case 'auth/invalid-api-key':
      return 'VITE_FIREBASE_API_KEY tidak valid. Periksa Environment Variables di Vercel.';
    default:
      return (err as { message?: string })?.message || 'Gagal masuk dengan Google. Silakan coba lagi.';
  }
}

export class FirebaseBackend implements BackendAdapter {
  readonly mode = 'firebase' as const;
  readonly isConfigured = true;

  private app: FirebaseApp;
  private auth: Auth;
  private db: Database;
  private provider: GoogleAuthProvider;
  private currentUser: AuthUser | null = null;

  constructor() {
    const cfg = getFirebaseEnvConfig();
    this.app = getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
    this.auth = getAuth(this.app);
    this.db = getDatabase(this.app);
    this.provider = new GoogleAuthProvider();
    this.provider.setCustomParameters({ prompt: 'select_account' });

    // Selesaikan hasil redirect login Google (fallback HP)
    getRedirectResult(this.auth).catch((err) => {
      console.warn('Redirect sign-in notice:', err?.code || err);
    });
  }

  onAuthChange(cb: (user: AuthUser | null) => void): UnsubscribeFn {
    return onAuthStateChanged(this.auth, (fbUser) => {
      this.currentUser = fbUser ? mapFirebaseUser(fbUser) : null;
      cb(this.currentUser);
    });
  }

  async signInWithGoogle(): Promise<AuthUser> {
    // Generate fresh token on explicit sign-in so newer device replaces old session
    const freshToken = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    try {
      sessionStorage.setItem(SESSION_TOKEN_KEY, freshToken);
    } catch {
      // ignore
    }

    try {
      const cred = await signInWithPopup(this.auth, this.provider);
      this.currentUser = mapFirebaseUser(cred.user);
      return this.currentUser;
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported'
      ) {
        await signInWithRedirect(this.auth, this.provider);
        throw new Error('Mengalihkan ke halaman login Google...');
      }
      throw new Error(formatFirebaseAuthError(err));
    }
  }

  async signOut(): Promise<void> {
    await fbSignOut(this.auth);
    this.currentUser = null;
  }

  getCurrentUser(): AuthUser | null {
    return this.currentUser;
  }

  private cleanPath(path: string): string {
    return path.replace(/^\/+/, '');
  }

  async read<T = unknown>(path: string): Promise<T | null> {
    const snap = await get(ref(this.db, this.cleanPath(path)));
    return snap.exists() ? (snap.val() as T) : null;
  }

  async write(path: string, value: unknown): Promise<void> {
    if (value === null || value === undefined) {
      await fbRemove(ref(this.db, this.cleanPath(path)));
    } else {
      await set(ref(this.db, this.cleanPath(path)), value);
    }
  }

  async update(path: string, partial: Record<string, unknown>): Promise<void> {
    await fbUpdate(ref(this.db, this.cleanPath(path)), partial);
  }

  async remove(path: string): Promise<void> {
    await fbRemove(ref(this.db, this.cleanPath(path)));
  }

  subscribe<T = unknown>(path: string, cb: (data: T | null) => void): UnsubscribeFn {
    const r = ref(this.db, this.cleanPath(path));
    return onValue(r, (snap) => {
      cb(snap.exists() ? (snap.val() as T) : null);
    });
  }

  onDisconnectRemove(path: string): UnsubscribeFn {
    const disc = onDisconnect(ref(this.db, this.cleanPath(path)));
    disc.remove().catch(() => {});
    return () => {
      disc.cancel().catch(() => {});
    };
  }

  async measurePing(): Promise<number> {
    const start = performance.now();
    try {
      await get(ref(this.db, 'session/status'));
    } catch {
      return 999;
    }
    return Math.round(performance.now() - start);
  }
}
