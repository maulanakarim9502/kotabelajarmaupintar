import type { AuthUser, GameSettings } from '../types';
import { DEFAULT_WEB_GURU_HASH, DEFAULT_RUANG_GURU_HASH } from './hash';
import { ServerSyncBackend } from './serverSyncBackend';
import { FirebaseBackend, isFirebaseConfigured } from './firebaseBackend';

export type UnsubscribeFn = () => void;

export interface BackendAdapter {
  readonly mode: 'firebase' | 'demo';
  readonly isConfigured: boolean;
  onAuthChange(cb: (user: AuthUser | null) => void): UnsubscribeFn;
  signInWithGoogle(demoOptions?: { name?: string; email?: string }): Promise<AuthUser>;
  signOut(): Promise<void>;
  getCurrentUser(): AuthUser | null;
  read<T = unknown>(path: string): Promise<T | null>;
  write(path: string, value: unknown): Promise<void>;
  update(path: string, partial: Record<string, unknown>): Promise<void>;
  remove(path: string): Promise<void>;
  subscribe<T = unknown>(path: string, cb: (data: T | null) => void): UnsubscribeFn;
  onDisconnectRemove(path: string): UnsubscribeFn;
  measurePing(): Promise<number>;
}

export const DEFAULT_SETTINGS: GameSettings = {
  minMisi: 0,
  speed: 7,
  roundSeconds: 45,
  arenaMode: 'auto',
  quizOn: true,
  quizSeconds: 6,
  difficulty: 'campuran',
  fullName: false,
};

export const DEFAULT_PASSWORD_HASHES = {
  webGuru: DEFAULT_WEB_GURU_HASH,
  ruangGuru: DEFAULT_RUANG_GURU_HASH,
};

export function createInitialAvatarDataUrl(name: string, bgColor = '#2e7d32'): string {
  const initial = (name.trim()[0] || 'P').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
    <rect width="96" height="96" fill="${bgColor}"/>
    <rect x="6" y="6" width="84" height="84" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="4"/>
    <text x="48" y="62" font-family="sans-serif" font-weight="800" font-size="44" text-anchor="middle" fill="#ffffff">${initial}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

let cachedBackend: BackendAdapter | null = null;

export function getBackend(): BackendAdapter {
  if (cachedBackend) return cachedBackend;
  if (isFirebaseConfigured()) {
    try {
      cachedBackend = new FirebaseBackend();
      return cachedBackend;
    } catch (err) {
      console.warn('Gagal menginisialisasi Firebase, beralih ke ServerSyncBackend:', err);
    }
  }
  cachedBackend = new ServerSyncBackend();
  return cachedBackend;
}
