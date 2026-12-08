import type { AppleRecord, Direction, SnakeRecord } from '../types';
import { decodeSegments, isOppositeDir, stepPoint } from './snakeEngine';

const ALL_DIRS: Direction[] = ['U', 'D', 'L', 'R'];

export const BOT_NAMES = [
  'Bima', 'Citra', 'Dafa', 'Eka', 'Farhan',
  'Gita', 'Hana', 'Ilham', 'Jihan', 'Kiki',
  'Laras', 'Miko', 'Nadia', 'Oki', 'Putri',
  'Qori', 'Raka', 'Sinta', 'Tio', 'Vina',
];

export function computeBotDirection(
  bot: SnakeRecord,
  allSnakes: Record<string, SnakeRecord>,
  apples: Record<string, AppleRecord>,
  arenaSize: number,
  now: number,
): Direction {
  const segs = decodeSegments(bot.segs);
  if (segs.length === 0) return bot.dir;
  const head = segs[0];

  const danger = new Set<string>();
  const protectedNow = (bot.spawnProtectUntil || 0) > now;
  if (!protectedNow) {
    for (const s of Object.values(allSnakes)) {
      if (!s.alive || s.state === 'safe' || s.state === 'quiz') continue;
      const pts = decodeSegments(s.segs);
      for (let i = 0; i < pts.length; i++) {
        // Skip tail tip since it moves forward
        if (i === pts.length - 1 && s.uid === bot.uid) continue;
        danger.add(`${pts[i].x},${pts[i].z}`);
      }
    }
  }

  // Cari apel terdekat yang tersedia
  const freeApples = Object.values(apples).filter(
    (a) => !a.claimedBy && !a.respawnAt,
  );
  let target: AppleRecord | null = null;
  let bestDist = Infinity;
  for (const a of freeApples) {
    const d = Math.abs(a.x - head.x) + Math.abs(a.z - head.z);
    if (d < bestDist) {
      bestDist = d;
      target = a;
    }
  }

  const validDirs = ALL_DIRS.filter((d) => !isOppositeDir(bot.dir, d));
  const safeDirs = validDirs.filter((d) => {
    const nxt = stepPoint(head, d);
    if (nxt.x < 0 || nxt.z < 0 || nxt.x >= arenaSize || nxt.z >= arenaSize) return false;
    return !danger.has(`${nxt.x},${nxt.z}`);
  });

  const candidates = safeDirs.length > 0 ? safeDirs : validDirs;
  if (!target) {
    // Hindari tepi bila tidak ada apel
    const center = arenaSize / 2;
    candidates.sort((a, b) => {
      const pa = stepPoint(head, a);
      const pb = stepPoint(head, b);
      return (
        Math.hypot(pa.x - center, pa.z - center) -
        Math.hypot(pb.x - center, pb.z - center)
      );
    });
    return candidates[0];
  }

  // Sedikit variasi agar bot terasa alami
  if (Math.random() < 0.08 && safeDirs.length > 1) {
    return safeDirs[Math.floor(Math.random() * safeDirs.length)];
  }

  candidates.sort((a, b) => {
    const pa = stepPoint(head, a);
    const pb = stepPoint(head, b);
    const da = Math.abs(pa.x - target!.x) + Math.abs(pa.z - target!.z);
    const db = Math.abs(pb.x - target!.x) + Math.abs(pb.z - target!.z);
    return da - db;
  });

  return candidates[0];
}
