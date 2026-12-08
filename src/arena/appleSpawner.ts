import type { AppleRecord, SnakeRecord } from '../types';
import { pickUniqueAppleLabels } from '../data/labelApel';
import { decodeSegments } from './snakeEngine';

function buildOccupiedSet(snakes: Record<string, SnakeRecord>, existing: AppleRecord[] = []): Set<string> {
  const occ = new Set<string>();
  for (const s of Object.values(snakes)) {
    if (!s.alive) continue;
    for (const p of decodeSegments(s.segs)) {
      occ.add(`${p.x},${p.z}`);
    }
  }
  for (const a of existing) {
    if (!a.respawnAt) {
      occ.add(`${a.x},${a.z}`);
    }
  }
  return occ;
}

export function findFreeAppleCell(
  arenaSize: number,
  occupied: Set<string>,
  existingApples: AppleRecord[],
): { x: number; z: number } {
  const pad = 2;
  const span = Math.max(2, arenaSize - pad * 2);
  let best = { x: Math.floor(arenaSize / 2), z: Math.floor(arenaSize / 2) };
  let bestDist = -1;

  // Sampling agar apel tersebar merata
  for (let attempt = 0; attempt < 48; attempt++) {
    const x = pad + Math.floor(Math.random() * span);
    const z = pad + Math.floor(Math.random() * span);
    if (occupied.has(`${x},${z}`)) continue;
    let minDist = 999;
    for (const a of existingApples) {
      if (a.respawnAt) continue;
      const d = Math.hypot(a.x - x, a.z - z);
      if (d < minDist) minDist = d;
    }
    if (minDist > bestDist) {
      bestDist = minDist;
      best = { x, z };
    }
    if (minDist >= 5) break;
  }

  if (occupied.has(`${best.x},${best.z}`)) {
    for (let z = 1; z < arenaSize - 1; z++) {
      for (let x = 1; x < arenaSize - 1; x++) {
        if (!occupied.has(`${x},${z}`)) return { x, z };
      }
    }
  }
  return best;
}

export function spawnRoundApples(
  count: number,
  arenaSize: number,
  snakes: Record<string, SnakeRecord>,
): Record<string, AppleRecord> {
  const labels = pickUniqueAppleLabels(count);
  const occupied = buildOccupiedSet(snakes);
  const list: AppleRecord[] = [];
  const map: Record<string, AppleRecord> = {};

  for (let i = 0; i < count; i++) {
    const pos = findFreeAppleCell(arenaSize, occupied, list);
    occupied.add(`${pos.x},${pos.z}`);
    const def = labels[i];
    const id = `a${i + 1}`;
    const apple: AppleRecord = {
      id,
      x: pos.x,
      z: pos.z,
      label: def.label,
      tag: def.tag,
      claimedBy: null,
      respawnAt: null,
    };
    list.push(apple);
    map[id] = apple;
  }
  return map;
}
