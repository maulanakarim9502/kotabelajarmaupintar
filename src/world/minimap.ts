import type { CityPresence, MissionProgress } from '../types';
import { CITY_BUILDINGS } from './buildings';

export function drawCityMinimap(
  canvas: HTMLCanvasElement,
  playerX: number,
  playerZ: number,
  playerRotY: number,
  others: CityPresence[],
  progress: Record<string, MissionProgress>,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const worldHalf = 46;

  const toMapX = (x: number) => ((x + worldHalf) / (worldHalf * 2)) * w;
  const toMapY = (z: number) => ((z + worldHalf) / (worldHalf * 2)) * h;

  // Rumput latar
  ctx.fillStyle = '#4f8c32';
  ctx.fillRect(0, 0, w, h);

  // Air batas tepi
  ctx.strokeStyle = '#2b82c9';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  // Jalan kota utama (salib & cincin)
  ctx.fillStyle = '#4b5563';
  const roadW = 14;
  ctx.fillRect(toMapX(-3.5), toMapY(-40), roadW, toMapY(40) - toMapY(-40));
  ctx.fillRect(toMapX(-36), toMapY(-2), toMapX(36) - toMapX(-36), roadW * 0.85);
  ctx.fillRect(toMapX(-14), toMapY(-24), roadW * 0.7, toMapY(36) - toMapY(-24));
  ctx.fillRect(toMapX(11), toMapY(-24), roadW * 0.7, toMapY(36) - toMapY(-24));
  ctx.fillRect(toMapX(-15), toMapY(-22), toMapX(15) - toMapX(-15), roadW * 0.65);
  ctx.fillRect(toMapX(-15), toMapY(18), toMapX(15) - toMapX(-15), roadW * 0.65);

  // Kolam taman tengah
  ctx.fillStyle = '#3390db';
  ctx.fillRect(toMapX(-4), toMapY(8), toMapX(4) - toMapX(-4), toMapY(15) - toMapY(8));

  // Bangunan
  for (const b of CITY_BUILDINGS) {
    const bx = toMapX(b.x - b.width / 2);
    const by = toMapY(b.z - b.depth / 2);
    const bw = Math.max(8, (b.width / (worldHalf * 2)) * w);
    const bh = Math.max(8, (b.depth / (worldHalf * 2)) * h);
    const done = b.missionId ? Boolean(progress[b.missionId]?.done) : false;

    ctx.fillStyle = b.isArena ? '#8bac0f' : done ? '#22c55e' : b.roofColor;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = b.isArena ? '#fef08a' : '#101612';
    ctx.lineWidth = b.isArena ? 2 : 1.5;
    ctx.strokeRect(bx, by, bw, bh);

    if (done) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', bx + bw / 2, by + bh / 2);
    } else if (b.isArena) {
      ctx.fillStyle = '#0f380f';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', bx + bw / 2, by + bh / 2);
    }
  }

  // Pemain lain
  for (const o of others) {
    const ox = toMapX(o.x);
    const oy = toMapY(o.z);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(ox - 2.5, oy - 2.5, 5, 5);
  }

  // Pemain lokal (panah arah)
  const px = toMapX(playerX);
  const py = toMapY(playerZ);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-playerRotY + Math.PI);
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#101612';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(4.5, 5);
  ctx.lineTo(0, 2.5);
  ctx.lineTo(-4.5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
