import type { Direction, GameSettings, LobbyEntry, SnakeRecord } from '../types';

export interface GridPoint {
  x: number;
  z: number;
}

export const SNAKE_COLORS = [
  '#22c55e', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6',
  '#06b6d4', '#f97316', '#84cc16', '#14b8a6', '#e11d48',
  '#6366f1', '#eab308', '#10b981', '#0ea5e9', '#d946ef',
  '#fb7185', '#a855f7', '#38bdf8', '#4ade80', '#facc15',
  '#2dd4bf', '#f43f5e', '#818cf8', '#fb923c', '#a3e635',
  '#60a5fa', '#c084fc', '#34d399', '#fbbf24', '#f472b6',
];

export function encodeSegments(segs: GridPoint[]): string {
  return segs.map((p) => `${p.x},${p.z}`).join(';');
}

export function decodeSegments(str: string | undefined | null): GridPoint[] {
  if (!str) return [];
  return str
    .split(';')
    .filter(Boolean)
    .map((pair) => {
      const [xs, zs] = pair.split(',');
      return { x: Number(xs) || 0, z: Number(zs) || 0 };
    });
}

export function isOppositeDir(a: Direction, b: Direction): boolean {
  return (
    (a === 'U' && b === 'D') ||
    (a === 'D' && b === 'U') ||
    (a === 'L' && b === 'R') ||
    (a === 'R' && b === 'L')
  );
}

export function isValidDir(d: unknown): d is Direction {
  return d === 'U' || d === 'D' || d === 'L' || d === 'R';
}

export function stepPoint(p: GridPoint, dir: Direction): GridPoint {
  if (dir === 'U') return { x: p.x, z: p.z - 1 };
  if (dir === 'D') return { x: p.x, z: p.z + 1 };
  if (dir === 'L') return { x: p.x - 1, z: p.z };
  return { x: p.x + 1, z: p.z };
}

// Ukuran grid dinamis (Bagian 7.1): 24x24 (<=10), 32x32 (11-20), 40x40 (21-30)
export function computeArenaSize(playerCount: number, mode: GameSettings['arenaMode']): number {
  if (mode === '24') return 24;
  if (mode === '32') return 32;
  if (mode === '40') return 40;
  if (playerCount <= 10) return 24;
  if (playerCount <= 20) return 32;
  return 40;
}

// Rumus jumlah apel WAJIB TEPAT (Bagian 7.2):
// N >= 3 -> N - 2
// N = 2  -> 1 (ronde final)
export function computeAppleCount(activePlayers: number): number {
  if (activePlayers >= 3) return activePlayers - 2;
  if (activePlayers === 2) return 1;
  return 0;
}

export function createRoundSnakes(
  participants: LobbyEntry[],
  arenaSize: number,
  prevSnakes: Record<string, SnakeRecord> | null,
  now: number,
): Record<string, SnakeRecord> {
  const result: Record<string, SnakeRecord> = {};
  const count = participants.length;
  const margin = 3;
  const inner = arenaSize - margin * 2 - 1;
  const perimeter = Math.max(4, inner * 4);

  participants.forEach((p, idx) => {
    const pos = Math.floor((idx / Math.max(1, count)) * perimeter);
    let hx = margin;
    let hz = margin;
    let dir: Direction = 'D';

    if (pos < inner) {
      // Sisi atas -> menghadap bawah
      hx = margin + pos;
      hz = margin;
      dir = 'D';
    } else if (pos < inner * 2) {
      // Sisi kanan -> menghadap kiri
      hx = arenaSize - margin - 1;
      hz = margin + (pos - inner);
      dir = 'L';
    } else if (pos < inner * 3) {
      // Sisi bawah -> menghadap atas
      hx = arenaSize - margin - 1 - (pos - inner * 2);
      hz = arenaSize - margin - 1;
      dir = 'U';
    } else {
      // Sisi kiri -> menghadap kanan
      hx = margin;
      hz = arenaSize - margin - 1 - (pos - inner * 3);
      dir = 'R';
    }

    const backDx = dir === 'L' ? 1 : dir === 'R' ? -1 : 0;
    const backDz = dir === 'U' ? 1 : dir === 'D' ? -1 : 0;
    const segs: GridPoint[] = [
      { x: hx, z: hz },
      { x: hx + backDx, z: hz + backDz },
      { x: hx + backDx * 2, z: hz + backDz * 2 },
    ];

    const prev = prevSnakes?.[p.uid];
    result[p.uid] = {
      uid: p.uid,
      name: p.isBot ? `${p.name} [BOT]` : p.name,
      segs: encodeSegments(segs),
      dir,
      alive: true,
      state: 'playing',
      score: prev?.score ?? 0,
      color: prev?.color ?? SNAKE_COLORS[idx % SNAKE_COLORS.length],
      eaten: prev?.eaten ?? 0,
      isBot: Boolean(p.isBot),
      spawnProtectUntil: now + 2000, // Perlindungan spawn 2 detik (Bagian 7.1)
      quizAppleId: null,
      quizAppleLabel: null,
      quizAppleTag: null,
      quizUntil: 0,
      quizOk: prev?.quizOk ?? 0,
      quizBad: prev?.quizBad ?? 0,
      roundOut: prev?.roundOut ?? 0,
    };
  });

  return result;
}
