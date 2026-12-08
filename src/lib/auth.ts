import type { AuthUser, AvatarSkin, PlayerRecord, UserRole } from '../types';
import type { BackendAdapter } from './backend';
import { emailToKey } from './hash';

export const DEFAULT_SKIN: AvatarSkin = {
  shirt: '#2e7d32',
  pants: '#1e3a5f',
  hair: '#3e2723',
  skin: '#f1c27d',
  hat: 'none',
  hatColor: '#d32f2f',
};

export const SKIN_PRESETS = {
  shirts: ['#2e7d32', '#1565c0', '#c62828', '#ef6c00', '#6a1b9a', '#00838f', '#d81b60', '#37474f'],
  pants: ['#1e3a5f', '#263238', '#4e342e', '#1b5e20', '#311b92', '#424242'],
  hairs: ['#21150f', '#3e2723', '#6d4c41', '#d4a017', '#b71c1c', '#1a237e', '#4a148c'],
  skins: ['#ffdbac', '#f1c27d', '#e0ac69', '#c68642', '#8d5524'],
  hats: [
    { id: 'none', label: 'Tanpa Topi' },
    { id: 'cap', label: 'Topi Rimba' },
    { id: 'beanie', label: 'Kupluk' },
    { id: 'bandana', label: 'Ikat Kepala' },
    { id: 'crown', label: 'Mahkota' },
  ] as const,
  hatColors: ['#d32f2f', '#1976d2', '#f59e0b', '#10b981', '#7c3aed', '#1f2937'],
};

export function getDisplayName(fullName: string, showFull: boolean): string {
  const trimmed = (fullName || 'Pemain').trim();
  if (showFull) return trimmed;
  return trimmed.split(/\s+/)[0] || trimmed;
}

export async function ensurePlayerRecord(
  backend: BackendAdapter,
  user: AuthUser,
): Promise<PlayerRecord> {
  const existing = await backend.read<PlayerRecord>(`players/${user.uid}`);
  const now = Date.now();
  if (existing) {
    const updated: PlayerRecord = {
      ...existing,
      uid: user.uid,
      name: user.name,
      email: user.email,
      photo: user.photo,
      skin: existing.skin || DEFAULT_SKIN,
      xp: typeof existing.xp === 'number' ? existing.xp : 0,
      progress: existing.progress || {},
      quizStats: existing.quizStats || {},
      activeSessionToken: user.sessionToken,
      lastSeen: now,
    };
    await backend.update(`players/${user.uid}`, {
      name: user.name,
      email: user.email,
      photo: user.photo,
      activeSessionToken: user.sessionToken,
      lastSeen: now,
    });
    return updated;
  }

  const fresh: PlayerRecord = {
    uid: user.uid,
    name: user.name,
    photo: user.photo,
    email: user.email,
    role: null,
    skin: DEFAULT_SKIN,
    xp: 0,
    seenObjectives: false,
    activeSessionToken: user.sessionToken,
    progress: {},
    quizStats: {},
    lastSeen: now,
  };
  await backend.write(`players/${user.uid}`, fresh);
  return fresh;
}

export async function updatePlayerRole(
  backend: BackendAdapter,
  uid: string,
  role: UserRole,
  email?: string,
): Promise<void> {
  await backend.update(`players/${uid}`, { role, lastSeen: Date.now() });
  // Jika belum ada guru terdaftar di /config/teachers, daftarkan guru pertama otomatis (setup awal)
  if (role === 'teacher' && email) {
    try {
      const teachers = await backend.read<Record<string, boolean>>('config/teachers');
      if (!teachers || Object.keys(teachers).length === 0) {
        await backend.write(`config/teachers/${emailToKey(email)}`, true);
      }
    } catch {
      // Di Firebase dengan security rules ketat, admin mendaftarkan email guru via console
    }
  }
}

export function countCompletedMissions(player: PlayerRecord | null): number {
  if (!player?.progress) return 0;
  return Object.values(player.progress).filter((p) => p && p.done).length;
}
