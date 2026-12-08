import * as THREE from 'three';
import type { LobbyEntry } from '../types';
import { DEFAULT_SKIN } from '../lib/auth';
import { createVoxelAvatar, type VoxelAvatarRig } from './avatar';
import {
  createVoxelTexturePack,
  detectSoftwareWebGL,
  scheduleNextFrame,
} from './voxelTextures';

export class LobbySceneController {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ReturnType<typeof createVoxelTexturePack>;
  private screenCanvas: HTMLCanvasElement;
  private screenTex: THREE.CanvasTexture;
  private avatars = new Map<string, { rig: VoxelAvatarRig; baseX: number; baseZ: number; phase: number }>();
  private entries: LobbyEntry[] = [];
  private snakeX = 0;
  private disposed = false;
  private frameId = 0;
  private frameIsTimeout = false;
  private lastTime = performance.now();
  private lastScreenDraw = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c1f10');
    this.scene.fog = new THREE.Fog('#0c1f10', 18, 42);

    this.camera = new THREE.PerspectiveCamera(
      54,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.2,
      80,
    );
    this.camera.position.set(0, 6.2, 13.5);
    this.camera.lookAt(0, 3.0, -5);

    this.textures = createVoxelTexturePack();

    // Lighting retro arcade hijau hangat
    this.scene.add(new THREE.HemisphereLight('#b7f0a0', '#122916', 0.9));
    const key = new THREE.DirectionalLight('#f4ffe6', 1.15);
    key.position.set(6, 12, 8);
    this.scene.add(key);

    // Lantai kotak hijau pixel
    const floorTex = this.textures.arcadeFloor.clone();
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(14, 12);
    floorTex.needsUpdate = true;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 24),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 }),
    );
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    // Dinding aula arcade
    const wallMat = new THREE.MeshStandardMaterial({ color: '#152b19', roughness: 0.85 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(28, 12, 0.8), wallMat);
    backWall.position.set(0, 6, -9);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 12, 24), wallMat);
    leftWall.position.set(-14, 6, 3);
    const rightWall = leftWall.clone();
    rightWall.position.x = 14;
    this.scene.add(backWall, leftWall, rightWall);

    // Pilar neon samping
    const neonMat = new THREE.MeshStandardMaterial({
      color: '#9bbc0f',
      emissive: new THREE.Color('#65a30d'),
      emissiveIntensity: 0.85,
    });
    for (const sx of [-10.5, 10.5]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 9, 0.45), neonMat);
      p.position.set(sx, 4.5, -8.3);
      this.scene.add(p);
    }

    // Layar besar di dinding depan
    this.screenCanvas = document.createElement('canvas');
    this.screenCanvas.width = 768;
    this.screenCanvas.height = 384;
    this.screenTex = new THREE.CanvasTexture(this.screenCanvas);
    this.screenTex.colorSpace = THREE.SRGBColorSpace;
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(15.2, 7.6, 0.5),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 }),
    );
    bezel.position.set(0, 5.4, -8.5);
    this.scene.add(bezel);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(14.2, 6.8),
      new THREE.MeshBasicMaterial({ map: this.screenTex }),
    );
    screen.position.set(0, 5.4, -8.22);
    this.scene.add(screen);

    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    this.redrawScreen();
    this.tick();
  }

  public syncLobbyEntries(entries: LobbyEntry[]) {
    this.entries = entries;
    const ids = new Set(entries.map((e) => e.uid));
    for (const [uid, item] of this.avatars.entries()) {
      if (!ids.has(uid)) {
        this.scene.remove(item.rig.root);
        item.rig.dispose();
        this.avatars.delete(uid);
      }
    }
    entries.slice(0, 28).forEach((entry, idx) => {
      if (!this.avatars.has(entry.uid)) {
        const col = idx % 7;
        const row = Math.floor(idx / 7);
        const bx = (col - 3) * 2.4 + (row % 2 === 0 ? 0 : 0.7);
        const bz = -3.8 + row * 2.5;
        const label = entry.isBot ? `${entry.name} [BOT]` : entry.name;
        const rig = createVoxelAvatar(label, entry.skin || DEFAULT_SKIN);
        rig.root.position.set(bx, 0, bz);
        rig.root.rotation.y = Math.PI;
        this.scene.add(rig.root);
        this.avatars.set(entry.uid, { rig, baseX: bx, baseZ: bz, phase: idx * 0.7 });
      }
    });
    this.redrawScreen();
  }

  private redrawScreen() {
    const ctx = this.screenCanvas.getContext('2d');
    if (!ctx) return;
    const w = this.screenCanvas.width;
    const h = this.screenCanvas.height;

    // Latar layar hijau pixel jadul
    ctx.fillStyle = '#8bac0f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(15, 56, 15, 0.08)';
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);

    ctx.strokeStyle = '#0f380f';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    // Header
    ctx.fillStyle = '#0f380f';
    ctx.textAlign = 'center';
    ctx.font = '800 32px "Plus Jakarta Sans", monospace';
    ctx.fillText('GEDUNG ULAR · RUANG TUNGGU', w / 2, 58);

    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `${this.entries.length} pemain siap  ·  Menunggu guru memulai permainan...`,
      w / 2,
      96,
    );

    // Daftar nama pemain
    ctx.textAlign = 'left';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    const maxShow = 18;
    const shown = this.entries.slice(0, maxShow);
    shown.forEach((p, idx) => {
      const col = Math.floor(idx / 6);
      const row = idx % 6;
      const x = 44 + col * 238;
      const y = 142 + row * 31;
      ctx.fillStyle = '#306230';
      ctx.fillRect(x, y - 16, 14, 14);
      ctx.fillStyle = '#0f380f';
      const label = p.isBot ? `${p.name} (BOT)` : p.name;
      ctx.fillText(label.slice(0, 18), x + 22, y - 3);
    });
    if (this.entries.length > maxShow) {
      ctx.textAlign = 'center';
      ctx.fillText(`+${this.entries.length - maxShow} pemain lainnya`, w / 2, 336);
    }

    // Cacing mini dekoratif meluncur di bagian bawah layar
    const segSize = 14;
    const sy = h - 38;
    for (let s = 0; s < 8; s++) {
      const sx = ((this.snakeX - s * (segSize + 2)) % (w - 60) + (w - 60)) % (w - 60) + 30;
      ctx.fillStyle = s === 0 ? '#0f380f' : '#306230';
      ctx.fillRect(sx, sy, segSize, segSize);
    }
    this.screenTex.needsUpdate = true;
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.08, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const elapsed = now * 0.001;

    this.camera.position.x = Math.sin(elapsed * 0.25) * 1.4;
    this.camera.lookAt(0, 3.3, -5);

    for (const item of this.avatars.values()) {
      const sway = Math.sin(elapsed * 1.2 + item.phase) * 0.35;
      item.rig.root.position.x = item.baseX + sway;
      item.rig.animate(dt, Math.abs(Math.cos(elapsed * 1.2 + item.phase)) > 0.7 ? 'walk' : 'idle', elapsed, 0);
    }

    if (now - this.lastScreenDraw > 120) {
      this.lastScreenDraw = now;
      this.snakeX += 14;
      this.redrawScreen();
    }

    this.renderer.render(this.scene, this.camera);
    scheduleNextFrame(this.renderer, this.isSoftwareGl, this.tick, (id, isTimeout) => {
      this.frameId = id;
      this.frameIsTimeout = isTimeout;
    });
  };

  public dispose() {
    this.disposed = true;
    if (this.frameIsTimeout) clearTimeout(this.frameId);
    else cancelAnimationFrame(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    for (const item of this.avatars.values()) item.rig.dispose();
    this.avatars.clear();
    this.screenTex.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
