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
  hairStyle: 'short',
  shirtStyle: 'plain',
  accessory: 'none',
  shoeColor: '#1f2937',
};

export const SKIN_PRESETS = {
  shirts: ['#2e7d32', '#1565c0', '#c62828', '#ef6c00', '#6a1b9a', '#00838f', '#d81b60', '#f8fafc', '#37474f', '#eab308'],
  pants: ['#1e3a5f', '#263238', '#4e342e', '#1b5e20', '#311b92', '#424242', '#7c2d12', '#0f766e'],
  hairs: ['#21150f', '#3e2723', '#6d4c41', '#d4a017', '#b71c1c', '#1a237e', '#4a148c', '#e2e8f0'],
  skins: ['#ffdbac', '#f1c27d', '#e0ac69', '#c68642', '#8d5524'],
  shoes: ['#1f2937', '#78350f', '#dc2626', '#1d4ed8', '#f8fafc', '#15803d'],
  hats: [
    { id: 'none', label: 'Tanpa Topi' },
    { id: 'cap', label: 'Topi Rimba' },
    { id: 'beanie', label: 'Kupluk' },
    { id: 'bandana', label: 'Ikat Kepala' },
    { id: 'crown', label: 'Mahkota' },
  ] as const,
  hatColors: ['#d32f2f', '#1976d2', '#f59e0b', '#10b981', '#7c3aed', '#1f2937', '#f8fafc'],
  hairStyles: [
    { id: 'short', label: 'Pendek' },
    { id: 'spiky', label: 'Spiky' },
    { id: 'bob', label: 'Bob' },
    { id: 'long', label: 'Panjang' },
  ] as const,
  shirtStyles: [
    { id: 'plain', label: 'Polos' },
    { id: 'striped', label: 'Garis' },
    { id: 'hoodie', label: 'Hoodie' },
    { id: 'uniform', label: 'Seragam SMP' },
  ] as const,
  accessories: [
    { id: 'none', label: 'Tanpa' },
    { id: 'glasses', label: 'Kacamata' },
    { id: 'backpack', label: 'Ransel' },
    { id: 'scarf', label: 'Syal' },
    { id: 'cape', label: 'Jubah' },
  ] as const,
};

export const CHARACTER_OUTFIT_PRESETS: { name: string; skin: AvatarSkin }[] = [
  {
    name: 'Siswa SMP',
    skin: {
      shirt: '#f8fafc',
      pants: '#1e3a5f',
      hair: '#21150f',
      skin: '#f1c27d',
      hat: 'none',
      hatColor: '#1976d2',
      hairStyle: 'short',
      shirtStyle: 'uniform',
      accessory: 'backpack',
      shoeColor: '#1f2937',
    },
  },
  {
    name: 'Siswi SMP',
    skin: {
      shirt: '#f8fafc',
      pants: '#1e3a5f',
      hair: '#3e2723',
      skin: '#ffdbac',
      hat: 'bandana',
      hatColor: '#d32f2f',
      hairStyle: 'long',
      shirtStyle: 'uniform',
      accessory: 'backpack',
      shoeColor: '#1f2937',
    },
  },
  {
    name: 'Penjelajah',
    skin: {
      shirt: '#2e7d32',
      pants: '#4e342e',
      hair: '#6d4c41',
      skin: '#e0ac69',
      hat: 'cap',
      hatColor: '#f59e0b',
      hairStyle: 'spiky',
      shirtStyle: 'hoodie',
      accessory: 'scarf',
      shoeColor: '#78350f',
    },
  },
  {
    name: 'Dokter Cilik',
    skin: {
      shirt: '#f8fafc',
      pants: '#0f766e',
      hair: '#21150f',
      skin: '#f1c27d',
      hat: 'none',
      hatColor: '#f8fafc',
      hairStyle: 'bob',
      shirtStyle: 'plain',
      accessory: 'glasses',
      shoeColor: '#f8fafc',
    },
  },
  {
    name: 'Koki Nutrisi',
    skin: {
      shirt: '#ef6c00',
      pants: '#263238',
      hair: '#3e2723',
      skin: '#c68642',
      hat: 'beanie',
      hatColor: '#f8fafc',
      hairStyle: 'short',
      shirtStyle: 'striped',
      accessory: 'scarf',
      shoeColor: '#1f2937',
    },
  },
  {
    name: 'Juara Pixel',
    skin: {
      shirt: '#6a1b9a',
      pants: '#311b92',
      hair: '#d4a017',
      skin: '#ffdbac',
      hat: 'crown',
      hatColor: '#f59e0b',
      hairStyle: 'spiky',
      shirtStyle: 'hoodie',
      accessory: 'cape',
      shoeColor: '#dc2626',
    },
  },
];

export function randomizeSkin(): AvatarSkin {
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
  return {
    shirt: pick(SKIN_PRESETS.shirts),
    pants: pick(SKIN_PRESETS.pants),
    hair: pick(SKIN_PRESETS.hairs),
    skin: pick(SKIN_PRESETS.skins),
    hat: pick(SKIN_PRESETS.hats).id,
    hatColor: pick(SKIN_PRESETS.hatColors),
    hairStyle: pick(SKIN_PRESETS.hairStyles).id,
    shirtStyle: pick(SKIN_PRESETS.shirtStyles).id,
    accessory: pick(SKIN_PRESETS.accessories).id,
    shoeColor: pick(SKIN_PRESETS.shoes),
  };
}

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
