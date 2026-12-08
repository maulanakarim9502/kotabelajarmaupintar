import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  AppleRecord,
  GraphicsQuality,
  SessionResultRecord,
  SnakeRecord,
} from '../types';
import {
  createTextSprite,
  createVoxelTexturePack,
  detectSoftwareWebGL,
  scheduleNextFrame,
} from '../world/voxelTextures';
import { decodeSegments } from './snakeEngine';

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface SnakeVisual {
  group: THREE.Group;
  segments: THREE.Mesh[];
  eyes: THREE.Group;
  nameSprite: THREE.Sprite;
  interpPos: { x: number; z: number }[];
  targetPos: { x: number; z: number }[];
  color: string;
  lastState: string;
}

interface AppleVisual {
  group: THREE.Group;
  body: THREE.Mesh;
  glow: THREE.Mesh;
  labelSprite: THREE.Sprite;
  label: string;
}

const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _dummy = new THREE.Object3D();

export type ArenaCameraMode = 'follow' | 'top';

export class ArenaSceneController {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private dirLight: THREE.DirectionalLight;
  private textures: ReturnType<typeof createVoxelTexturePack>;
  private envTex: THREE.Texture | null = null;

  private arenaGroup = new THREE.Group();
  private podiumGroup = new THREE.Group();
  private builtArenaSize = 0;

  private snakeVisuals = new Map<string, SnakeVisual>();
  private appleVisuals = new Map<string, AppleVisual>();
  private particles: Particle[] = [];
  private confetti: { mesh: THREE.Mesh; vy: number; rx: number; rz: number }[] = [];

  private localUid: string;
  private cameraMode: ArenaCameraMode;
  private watchUid: string | null = null;
  private shakeStrength = 0;
  private podiumActive = false;

  private disposed = false;
  private frameId = 0;
  private frameIsTimeout = false;
  private lastTime = performance.now();
  private sharedSegGeo = new THREE.BoxGeometry(0.86, 0.72, 0.86);
  private sharedPartGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  private onAutoDowngrade?: (q: GraphicsQuality) => void;
  private quality: GraphicsQuality;
  private fpsFrames = 0;
  private fpsAccum = 0;
  private lowFpsStreak = 0;

  constructor(
    container: HTMLElement,
    localUid: string,
    defaultCam: ArenaCameraMode,
    quality: GraphicsQuality,
    onAutoDowngrade?: (q: GraphicsQuality) => void,
  ) {
    this.container = container;
    this.localUid = localUid;
    this.cameraMode = defaultCam;
    this.quality = quality;
    this.onAutoDowngrade = onAutoDowngrade;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && quality === 'high',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#8ecae6');
    this.scene.fog = new THREE.Fog('#8ecae6', 50, 125);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 0.4;
    pmrem.dispose();

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.2, 180);

    this.scene.add(new THREE.HemisphereLight('#e6f7ff', '#3a5a2c', 0.9));
    this.dirLight = new THREE.DirectionalLight('#fff5db', 1.4);
    this.dirLight.position.set(22, 42, 18);
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.025;
    this.scene.add(this.dirLight);

    this.textures = createVoxelTexturePack();
    this.scene.add(this.arenaGroup);
    this.scene.add(this.podiumGroup);
    this.podiumGroup.visible = false;

    this.buildArena(24);
    this.applyQuality(quality);
    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    this.tick();
  }

  public applyQuality(q: GraphicsQuality) {
    this.quality = q;
    const cap = this.isSoftwareGl ? 1 : q === 'high' ? 2 : q === 'medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    const shadows = !this.isSoftwareGl && q !== 'low';
    this.renderer.shadowMap.enabled = shadows;
    this.dirLight.castShadow = shadows;
    const ms = q === 'high' ? 1024 : 512;
    this.dirLight.shadow.mapSize.set(ms, ms);
  }

  public setCameraMode(mode: ArenaCameraMode) {
    this.cameraMode = mode;
  }

  public setWatchUid(uid: string | null) {
    this.watchUid = uid;
  }

  public buildArena(size: number) {
    if (size === this.builtArenaSize) return;
    this.builtArenaSize = size;

    while (this.arenaGroup.children.length > 0) {
      const c = this.arenaGroup.children[0];
      this.arenaGroup.remove(c);
    }

    const half = size / 2;
    const d = half + 6;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.camera.updateProjectionMatrix();

    // Padang rumput luas di luar arena agar natural
    const outerTex = this.textures.grass.clone();
    outerTex.wrapS = THREE.RepeatWrapping;
    outerTex.wrapT = THREE.RepeatWrapping;
    outerTex.repeat.set(60, 60);
    outerTex.needsUpdate = true;
    const outer = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.MeshStandardMaterial({ map: outerTex, roughness: 0.96 }),
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(half - 0.5, -0.35, half - 0.5);
    this.arenaGroup.add(outer);

    // Lantai grid rumput berpetak (InstancedMesh untuk checkerboard tajam)
    const tileGeo = new THREE.BoxGeometry(1, 0.3, 1);
    const tileMat = new THREE.MeshStandardMaterial({
      map: this.textures.grassArena,
      roughness: 0.88,
    });
    const tiles = new THREE.InstancedMesh(tileGeo, tileMat, size * size);
    tiles.receiveShadow = true;
    const colA = new THREE.Color('#ffffff');
    const colB = new THREE.Color('#dcefd4');
    let ti = 0;
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        _dummy.position.set(x, -0.15, z);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        tiles.setMatrixAt(ti, _dummy.matrix);
        tiles.setColorAt(ti, (x + z) % 2 === 0 ? colA : colB);
        ti++;
      }
    }
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    tiles.computeBoundingSphere();
    this.arenaGroup.add(tiles);

    // Tepi balok batu + pagar kayu (InstancedMesh)
    const wallCoords: [number, number][] = [];
    for (let i = -1; i <= size; i++) {
      wallCoords.push([i, -1], [i, size]);
    }
    for (let i = 0; i < size; i++) {
      wallCoords.push([-1, i], [size, i]);
    }
    const wallInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1.15, 1),
      new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.85 }),
      wallCoords.length,
    );
    wallInst.castShadow = true;
    wallInst.receiveShadow = true;
    wallCoords.forEach(([wx, wz], idx) => {
      _dummy.position.set(wx, 0.42, wz);
      _dummy.updateMatrix();
      wallInst.setMatrixAt(idx, _dummy.matrix);
    });
    wallInst.instanceMatrix.needsUpdate = true;
    wallInst.computeBoundingSphere();
    this.arenaGroup.add(wallInst);

    // Hiasan pohon voxel di luar arena
    const treePositions: [number, number][] = [];
    for (let i = -4; i <= size + 4; i += 6) {
      treePositions.push([i, -5.5], [i, size + 5.5], [-5.5, i], [size + 5.5, i]);
    }
    const trunkInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.9, 2.8, 0.9),
      new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.9 }),
      treePositions.length,
    );
    const leafInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.8, 2.4, 2.8),
      new THREE.MeshStandardMaterial({ map: this.textures.leaf, roughness: 0.8 }),
      treePositions.length,
    );
    treePositions.forEach(([tx, tz], idx) => {
      _dummy.position.set(tx, 1.1, tz);
      _dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, _dummy.matrix);
      _dummy.position.set(tx, 3.2, tz);
      _dummy.updateMatrix();
      leafInst.setMatrixAt(idx, _dummy.matrix);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    leafInst.computeBoundingSphere();
    this.arenaGroup.add(trunkInst, leafInst);
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count = 12) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sharedPartGeo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 4.5;
      this.particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 3.5 + Math.random() * 4.5,
        vz: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
      });
    }
  }

  public syncState(
    arenaSize: number,
    snakes: Record<string, SnakeRecord>,
    apples: Record<string, AppleRecord>,
  ) {
    if (arenaSize && arenaSize !== this.builtArenaSize) {
      this.buildArena(arenaSize);
    }

    // Sync Snakes
    const seenSnakes = new Set<string>();
    const now = Date.now();
    for (const [uid, rec] of Object.entries(snakes)) {
      seenSnakes.add(uid);
      const pts = decodeSegments(rec.segs);
      let vis = this.snakeVisuals.get(uid);

      if (!vis) {
        const group = new THREE.Group();
        const eyes = new THREE.Group();
        const ewMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
        const epMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
        for (const sx of [-0.22, 0.22]) {
          const ew = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), ewMat);
          ew.position.set(sx, 0.16, -0.44);
          const ep = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.1), epMat);
          ep.position.set(sx, 0.16, -0.46);
          eyes.add(ew, ep);
        }
        group.add(eyes);

        const nameSprite = createTextSprite(rec.name, {
          bg: uid === this.localUid ? 'rgba(20, 83, 45, 0.9)' : 'rgba(15, 23, 42, 0.8)',
          border: uid === this.localUid ? '#facc15' : rec.color,
          color: '#ffffff',
          fontSize: 30,
          scaleX: 2.8,
          scaleY: 0.54,
        });
        group.add(nameSprite);

        this.scene.add(group);
        vis = {
          group,
          segments: [],
          eyes,
          nameSprite,
          interpPos: pts.map((p) => ({ ...p })),
          targetPos: pts.map((p) => ({ ...p })),
          color: rec.color,
          lastState: rec.state,
        };
        this.snakeVisuals.set(uid, vis);
      }

      // Efek partikel saat LOLOS atau GUGUR
      if (vis.lastState !== rec.state && pts.length > 0) {
        if (rec.state === 'safe') {
          this.spawnBurst(pts[0].x, 0.6, pts[0].z, '#4ade80', 14);
        } else if (rec.state === 'out') {
          this.spawnBurst(pts[0].x, 0.6, pts[0].z, rec.color, 18);
          if (uid === this.localUid) this.shakeStrength = 0.55;
        }
      }
      vis.lastState = rec.state;

      const visible = rec.alive && (rec.state === 'playing' || rec.state === 'quiz');
      vis.group.visible = visible && !this.podiumActive;
      if (!visible) continue;

      // Sesuaikan jumlah segmen mesh
      const baseColor = new THREE.Color(rec.color);
      while (vis.segments.length < pts.length) {
        const i = vis.segments.length;
        const c = baseColor.clone().offsetHSL(0, 0, Math.min(0.18, -i * 0.025));
        const mat = new THREE.MeshStandardMaterial({
          color: c,
          roughness: i === 0 ? 0.35 : 0.55,
          transparent: true,
          opacity: 1,
        });
        const m = new THREE.Mesh(this.sharedSegGeo, mat);
        m.castShadow = i < 4;
        m.receiveShadow = true;
        vis.group.add(m);
        vis.segments.push(m);
      }
      while (vis.segments.length > pts.length) {
        const popped = vis.segments.pop()!;
        vis.group.remove(popped);
        (popped.material as THREE.Material).dispose();
      }

      const isGhost = rec.state === 'quiz' || (rec.spawnProtectUntil || 0) > now;
      vis.segments.forEach((m, i) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.opacity = isGhost ? 0.42 : 1.0;
        const scale = i === 0 ? 1.06 : Math.max(0.76, 1 - i * 0.03);
        m.scale.set(scale, i === 0 ? 1.08 : scale, scale);
      });

      // Update rotasi mata sesuai arah
      if (rec.dir === 'U') vis.eyes.rotation.y = 0;
      else if (rec.dir === 'D') vis.eyes.rotation.y = Math.PI;
      else if (rec.dir === 'L') vis.eyes.rotation.y = Math.PI / 2;
      else vis.eyes.rotation.y = -Math.PI / 2;

      vis.targetPos = pts.map((p) => ({ ...p }));
      while (vis.interpPos.length < pts.length) {
        const last = pts[vis.interpPos.length];
        vis.interpPos.push({ x: last.x, z: last.z });
      }
      if (vis.interpPos.length > pts.length) {
        vis.interpPos.length = pts.length;
      }
    }

    for (const [uid, vis] of this.snakeVisuals.entries()) {
      if (!seenSnakes.has(uid)) {
        this.scene.remove(vis.group);
        this.snakeVisuals.delete(uid);
      }
    }

    // Sync Apples
    const seenApples = new Set<string>();
    for (const [id, rec] of Object.entries(apples)) {
      const show = !rec.claimedBy && !rec.respawnAt && !this.podiumActive;
      seenApples.add(id);
      let av = this.appleVisuals.get(id);
      if (!av) {
        const group = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(0.72, 0.72, 0.72),
          new THREE.MeshStandardMaterial({
            color: '#ef4444',
            emissive: new THREE.Color('#991b1b'),
            emissiveIntensity: 0.35,
            roughness: 0.3,
          }),
        );
        body.castShadow = true;
        const stem = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.28, 0.14),
          new THREE.MeshStandardMaterial({ color: '#78350f' }),
        );
        stem.position.y = 0.45;
        const leaf = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.12, 0.18),
          new THREE.MeshStandardMaterial({ color: '#22c55e' }),
        );
        leaf.position.set(0.2, 0.48, 0);
        body.add(stem, leaf);

        const glow = new THREE.Mesh(
          new THREE.CircleGeometry(0.62, 12),
          new THREE.MeshBasicMaterial({
            color: '#fef08a',
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
          }),
        );
        glow.rotation.x = -Math.PI / 2;
        glow.position.y = 0.03;

        const labelSprite = createTextSprite(rec.label, {
          bg: 'rgba(127, 29, 29, 0.92)',
          border: '#fde047',
          color: '#fef9c3',
          fontSize: 32,
          scaleX: 3.1,
          scaleY: 0.64,
        });
        labelSprite.position.set(0, 1.55, 0);

        group.add(glow, body, labelSprite);
        this.scene.add(group);
        av = { group, body, glow, labelSprite, label: rec.label };
        this.appleVisuals.set(id, av);
      }

      if (av.group.visible && !show) {
        this.spawnBurst(rec.x, 0.6, rec.z, '#ef4444', 10);
      }
      av.group.visible = show;
      av.group.position.set(rec.x, 0, rec.z);
    }

    for (const [id, av] of this.appleVisuals.entries()) {
      if (!seenApples.has(id)) {
        this.scene.remove(av.group);
        this.appleVisuals.delete(id);
      }
    }
  }

  public showPodium(results: SessionResultRecord[]) {
    this.podiumActive = true;
    this.arenaGroup.visible = false;
    this.podiumGroup.visible = true;
    while (this.podiumGroup.children.length > 0) {
      this.podiumGroup.remove(this.podiumGroup.children[0]);
    }
    this.confetti = [];

    const top3 = [...results].sort((a, b) => a.rank - b.rank).slice(0, 3);
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.6, 16),
      new THREE.MeshStandardMaterial({ map: this.textures.arcadeFloor, roughness: 0.7 }),
    );
    floor.position.y = -0.3;
    this.podiumGroup.add(floor);

    const slots = [
      { idx: 0, x: 0, h: 3.2, color: '#facc15', label: 'JUARA 1' },
      { idx: 1, x: -3.4, h: 2.2, color: '#cbd5e1', label: 'JUARA 2' },
      { idx: 2, x: 3.4, h: 1.5, color: '#d97706', label: 'FINALIS 3' },
    ];

    slots.forEach((slot) => {
      const winner = top3[slot.idx];
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, slot.h, 2.6),
        new THREE.MeshStandardMaterial({ color: slot.color, roughness: 0.35, metalness: 0.35 }),
      );
      box.position.set(slot.x, slot.h / 2, 0);
      this.podiumGroup.add(box);

      if (winner) {
        // Cacing juara mini di atas podium
        const wormCol = slot.idx === 0 ? '#22c55e' : slot.idx === 1 ? '#3b82f6' : '#ec4899';
        const segM = new THREE.MeshStandardMaterial({ color: wormCol, roughness: 0.4 });
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), segM);
        b1.position.set(slot.x, slot.h + 0.48, -0.3);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.05), segM);
        b2.position.set(slot.x, slot.h + 1.35, 0.15);
        this.podiumGroup.add(b1, b2);

        const tag = createTextSprite(winner.name, {
          bg: 'rgba(15, 23, 42, 0.92)',
          border: slot.color,
          color: '#ffffff',
          fontSize: 30,
          subtext: `${slot.label} · ${winner.apples} apel`,
          scaleX: 3.6,
          scaleY: 0.95,
        });
        tag.position.set(slot.x, slot.h + 2.75, 0);
        this.podiumGroup.add(tag);
      }
    });

    // Konfeti kubus
    const cColors = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#ec4899', '#a855f7'];
    for (let i = 0; i < 65; i++) {
      const cm = new THREE.Mesh(
        this.sharedPartGeo,
        new THREE.MeshStandardMaterial({ color: cColors[i % cColors.length], roughness: 0.4 }),
      );
      cm.position.set((Math.random() - 0.5) * 16, 4 + Math.random() * 10, (Math.random() - 0.5) * 10);
      this.podiumGroup.add(cm);
      this.confetti.push({
        mesh: cm,
        vy: 1.6 + Math.random() * 2.2,
        rx: (Math.random() - 0.5) * 5,
        rz: (Math.random() - 0.5) * 5,
      });
    }
  }

  public hidePodium() {
    this.podiumActive = false;
    this.arenaGroup.visible = true;
    this.podiumGroup.visible = false;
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

    // Auto-downgrade FPS monitor
    if (!this.isSoftwareGl && this.quality !== 'low') {
      this.fpsFrames++;
      this.fpsAccum += dt;
      if (this.fpsAccum >= 2.5) {
        const fps = this.fpsFrames / this.fpsAccum;
        this.fpsFrames = 0;
        this.fpsAccum = 0;
        if (fps < 28) {
          this.lowFpsStreak++;
          if (this.lowFpsStreak >= 2) {
            const next: GraphicsQuality = this.quality === 'high' ? 'medium' : 'low';
            this.applyQuality(next);
            this.onAutoDowngrade?.(next);
            this.lowFpsStreak = 0;
          }
        } else {
          this.lowFpsStreak = 0;
        }
      }
    }

    if (this.podiumActive) {
      this.camera.position.set(Math.sin(elapsed * 0.45) * 3.5, 5.2, 11.5);
      this.camera.lookAt(0, 2.5, 0);
      for (const cf of this.confetti) {
        cf.mesh.position.y -= cf.vy * dt;
        cf.mesh.rotation.x += cf.rx * dt;
        cf.mesh.rotation.z += cf.rz * dt;
        if (cf.mesh.position.y < 0.2) cf.mesh.position.y = 12;
      }
    } else {
      // Interpolasi 60 FPS cacing antar tick host
      const lerpAlpha = 1 - Math.exp(-16 * dt);
      for (const vis of this.snakeVisuals.values()) {
        if (!vis.group.visible) continue;
        for (let i = 0; i < vis.segments.length; i++) {
          const ip = vis.interpPos[i];
          const tp = vis.targetPos[i];
          if (!ip || !tp) continue;
          ip.x += (tp.x - ip.x) * lerpAlpha;
          ip.z += (tp.z - ip.z) * lerpAlpha;
          const wiggle = i > 0 ? Math.sin(elapsed * 10 + i * 0.9) * 0.04 : 0;
          vis.segments[i].position.set(ip.x, 0.4 + Math.abs(wiggle), ip.z);
        }
        if (vis.interpPos[0]) {
          vis.eyes.position.set(vis.interpPos[0].x, 0.44, vis.interpPos[0].z);
          vis.nameSprite.position.set(vis.interpPos[0].x, 1.55, vis.interpPos[0].z);
        }
      }

      // Animasi apel berputar & melayang naik-turun
      for (const av of this.appleVisuals.values()) {
        if (!av.group.visible) continue;
        av.body.rotation.y += dt * 1.9;
        av.body.position.y = 0.56 + Math.sin(elapsed * 3.4 + av.group.position.x) * 0.14;
      }

      // Kamera arena
      const center = (this.builtArenaSize - 1) / 2;
      const focusUid = this.watchUid || this.localUid;
      const focusVis = this.snakeVisuals.get(focusUid);

      if (this.cameraMode === 'follow' && focusVis && focusVis.group.visible && focusVis.interpPos[0]) {
        const head = focusVis.interpPos[0];
        _camTarget.set(head.x, 0.5, head.z);
        _camDesired.set(head.x, 11.5, head.z + 9.2);
      } else {
        const dist = this.builtArenaSize * 1.04;
        _camTarget.set(center, 0, center);
        _camDesired.set(center, dist, center + this.builtArenaSize * 0.34);
      }

      if (this.shakeStrength > 0.01) {
        _camDesired.x += (Math.random() - 0.5) * this.shakeStrength;
        _camDesired.y += (Math.random() - 0.5) * this.shakeStrength;
        this.shakeStrength *= Math.exp(-8 * dt);
      }

      this.camera.position.lerp(_camDesired, 1 - Math.exp(-7 * dt));
      this.camera.lookAt(_camTarget);
    }

    // Update partikel kubus
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.1, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
      const sc = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(sc);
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
    this.sharedSegGeo.dispose();
    this.sharedPartGeo.dispose();
    this.textures.dispose();
    this.envTex?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
