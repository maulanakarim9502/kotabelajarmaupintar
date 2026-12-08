import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getRegionalWeather } from '../lib/weather';
import type {
  AvatarSkin,
  BuildingInfo,
  CityPresence,
  EmoteType,
  GraphicsQuality,
  SessionStatus,
} from '../types';
import {
  createVoxelTexturePack,
  detectSoftwareWebGL,
  scheduleNextFrame,
} from './voxelTextures';
import {
  CITY_BUILDINGS,
  buildVoxelBuilding,
  updateArenaDoorSprite,
  type BuiltBuilding,
} from './buildings';
import { createVoxelAvatar, type VoxelAvatarRig } from './avatar';
import { createBuildingNpc, type CityNpc } from './npc';
import { gameAudio } from '../lib/audio';

const WORLD_LIMIT = 41.5;
const MAX_REMOTE_AVATARS = 40;

const _vec3 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _dummy = new THREE.Object3D();

export interface CitySceneCallbacks {
  onNearbyBuilding: (building: BuildingInfo | null) => void;
  onPresenceTick: (pos: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    anim: 'idle' | 'walk' | 'run' | 'jump';
  }) => void;
  onInteractKey: () => void;
  onAutoDowngradeQuality?: (next: GraphicsQuality) => void;
  onMinimapTick?: (x: number, z: number, rotY: number) => void;
}

export class CitySceneController {
  private container: HTMLElement;
  private callbacks: CitySceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private dirLight: THREE.DirectionalLight;
  private textures: ReturnType<typeof createVoxelTexturePack>;
  private buildings: BuiltBuilding[] = [];
  private npcs: CityNpc[] = [];
  private clouds: THREE.Mesh[] = [];
  private localAvatar: VoxelAvatarRig;
  private remoteAvatars = new Map<
    string,
    {
      rig: VoxelAvatarRig;
      targetX: number;
      targetY: number;
      targetZ: number;
      targetRotY: number;
      anim: 'idle' | 'walk' | 'run' | 'jump';
      skinHash: string;
    }
  >();

  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private playerZ = 4;
  private playerRotY = Math.PI; // menghadap Utara (Balai Informasi & Gedung Ular)
  private camYaw = Math.PI;
  private camPitch = 0.34;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;

  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private mobileSprint = false;
  private mobileJumpHeld = false;
  private isDraggingCam = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private activeCamPointerId: number | null = null;

  private disposed = false;
  private frameTimerId = 0;
  private frameIsTimeout = false;
  private lastTime = performance.now();
  private lastPresenceSent = 0;
  private lastMinimapSent = 0;
  private lastStepSound = 0;
  private lastNearbyId: string | null = null;
  private quality: GraphicsQuality = 'medium';
  private fpsFrames = 0;
  private fpsAccum = 0;
  private lowFpsStreak = 0;
  private arenaDoorLastText = '';
  private envTex: THREE.Texture | null = null;

  constructor(
    container: HTMLElement,
    playerName: string,
    playerSkin: AvatarSkin,
    initialQuality: GraphicsQuality,
    callbacks: CitySceneCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.quality = initialQuality;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && initialQuality === 'high',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    this.scene = new THREE.Scene();
    const weather = getRegionalWeather();
    const skyColor = new THREE.Color(weather.sky);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.Fog(weather.fog, 55, 135);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 0.45;
    pmrem.dispose();

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.2, 220);

    // Warm/cool outdoor lighting matched to regional time/weather
    const hemi = new THREE.HemisphereLight(weather.hemiSky, weather.hemiGround, 0.85);
    this.scene.add(hemi);

    this.dirLight = new THREE.DirectionalLight(weather.light, 1.45);
    this.dirLight.position.set(36, 56, 28);
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.03;
    const d = 48;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 140;
    this.scene.add(this.dirLight);

    const rim = new THREE.DirectionalLight('#b9e2ff', 0.35);
    rim.position.set(-35, 22, -40);
    this.scene.add(rim);

    this.textures = createVoxelTexturePack();
    this.buildWorld();

    this.localAvatar = createVoxelAvatar(playerName, playerSkin);
    this.localAvatar.root.position.set(this.playerX, 0, this.playerZ);
    this.localAvatar.root.rotation.y = this.playerRotY;
    this.scene.add(this.localAvatar.root);

    this.applyQuality(initialQuality);
    this.handleResize();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.tick();
  }

  private buildWorld() {
    // 1. Extended outer meadow + water perimeter (natural outdoor horizon, never boxed void)
    const outerGrassTex = this.textures.grass.clone();
    outerGrassTex.wrapS = THREE.RepeatWrapping;
    outerGrassTex.wrapT = THREE.RepeatWrapping;
    outerGrassTex.repeat.set(90, 90);
    outerGrassTex.needsUpdate = true;

    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(280, 280),
      new THREE.MeshStandardMaterial({ map: outerGrassTex, roughness: 0.96 }),
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.55;
    this.scene.add(outerGround);

    // Water canal surrounding playable island
    const waterTex = this.textures.water.clone();
    waterTex.wrapS = THREE.RepeatWrapping;
    waterTex.wrapT = THREE.RepeatWrapping;
    waterTex.repeat.set(42, 42);
    waterTex.needsUpdate = true;
    const waterPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(118, 118),
      new THREE.MeshStandardMaterial({
        map: waterTex,
        roughness: 0.22,
        metalness: 0.12,
      }),
    );
    waterPlane.rotation.x = -Math.PI / 2;
    waterPlane.position.y = -0.25;
    this.scene.add(waterPlane);

    // Main playable island base (dirt wall + grass top)
    const islandGrassTex = this.textures.grass.clone();
    islandGrassTex.wrapS = THREE.RepeatWrapping;
    islandGrassTex.wrapT = THREE.RepeatWrapping;
    islandGrassTex.repeat.set(45, 45);
    islandGrassTex.needsUpdate = true;

    const islandTop = new THREE.Mesh(
      new THREE.BoxGeometry(90, 0.8, 90),
      [
        new THREE.MeshStandardMaterial({ map: this.textures.dirt, roughness: 0.95 }),
        new THREE.MeshStandardMaterial({ map: this.textures.dirt, roughness: 0.95 }),
        new THREE.MeshStandardMaterial({ map: islandGrassTex, roughness: 0.92 }),
        new THREE.MeshStandardMaterial({ map: this.textures.dirt, roughness: 0.95 }),
        new THREE.MeshStandardMaterial({ map: this.textures.dirt, roughness: 0.95 }),
        new THREE.MeshStandardMaterial({ map: this.textures.dirt, roughness: 0.95 }),
      ],
    );
    islandTop.position.y = -0.4;
    islandTop.receiveShadow = true;
    this.scene.add(islandTop);

    // 2. Jalan batu & trotoar (offset Y >= 0.02 anti Z-fighting)
    const addRoad = (x: number, z: number, w: number, d: number) => {
      const rTex = this.textures.road.clone();
      rTex.wrapS = THREE.RepeatWrapping;
      rTex.wrapT = THREE.RepeatWrapping;
      rTex.repeat.set(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(d / 2)));
      rTex.needsUpdate = true;
      const sw = new THREE.Mesh(
        new THREE.BoxGeometry(w + 1.6, 0.04, d + 1.6),
        new THREE.MeshStandardMaterial({ map: this.textures.sidewalk, roughness: 0.88 }),
      );
      sw.position.set(x, 0.02, z);
      sw.receiveShadow = true;
      this.scene.add(sw);

      const rd = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.06, d),
        new THREE.MeshStandardMaterial({ map: rTex, roughness: 0.84 }),
      );
      rd.position.set(x, 0.04, z);
      rd.receiveShadow = true;
      this.scene.add(rd);
    };

    addRoad(0, 0, 5.2, 62); // Jalan poros Utara-Selatan
    addRoad(0, 0, 34, 4.6); // Jalan poros Barat-Timur
    addRoad(-12.5, 9, 4.2, 54); // Jalan Barat (Pasar, Dapur, Museum)
    addRoad(12.5, 9, 4.2, 54); // Jalan Timur (Warung, Minimarket, Puskesmas)
    addRoad(0, -21, 29, 4.2); // Plaza depan Gedung Ular
    addRoad(0, 21, 29, 4.2); // Jalan Selatan (Lab)

    // Kolam taman di pusat selatan (x: 0, z: 11.5)
    const pondBorder = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.25, 6.2),
      new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.85 }),
    );
    pondBorder.position.set(0, 0.125, 11.5);
    pondBorder.receiveShadow = true;
    this.scene.add(pondBorder);

    const pondWater = new THREE.Mesh(
      new THREE.BoxGeometry(7.0, 0.28, 5.0),
      new THREE.MeshStandardMaterial({
        map: this.textures.water,
        roughness: 0.15,
        metalness: 0.18,
      }),
    );
    pondWater.position.set(0, 0.14, 11.5);
    this.scene.add(pondWater);

    // 3. Pagar kayu batas pulau (InstancedMesh)
    const fencePositions: [number, number][] = [];
    for (let i = -43; i <= 43; i += 2.5) {
      fencePositions.push([i, -43.5], [i, 43.5], [-43.5, i], [43.5, i]);
    }
    const postGeo = new THREE.BoxGeometry(0.32, 1.25, 0.32);
    const postMat = new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.82 });
    const postInst = new THREE.InstancedMesh(postGeo, postMat, fencePositions.length);
    fencePositions.forEach(([fx, fz], i) => {
      _dummy.position.set(fx, 0.625, fz);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      postInst.setMatrixAt(i, _dummy.matrix);
    });
    postInst.instanceMatrix.needsUpdate = true;
    postInst.computeBoundingSphere();
    this.scene.add(postInst);

    // 4. Pohon voxel & bunga (InstancedMesh untuk performa 60 FPS)
    const treeCoords: [number, number, number][] = [
      [-37, -34, 1.1], [-34, -24, 0.95], [-38, -2, 1.05], [-37, 19, 1.15], [-36, 38, 1.0],
      [37, -34, 1.0], [34, -24, 1.1], [38, -2, 0.92], [37, 19, 1.08], [36, 38, 1.05],
      [-17, -34, 1.05], [17, -34, 0.98], [-12, -37, 1.12], [12, -37, 1.0],
      [-7, 10, 0.85], [7, 10, 0.88], [-7, 15, 0.82], [7, 15, 0.9],
      [-35, -39, 1.1], [35, -39, 1.12], [-12, 39, 1.0], [12, 39, 1.04],
      [-26, -34, 0.95], [26, -34, 1.02],
      // Pohon dekoratif di luar pulau untuk horizon alami
      [-65, -45, 1.4], [-72, 10, 1.5], [-60, 58, 1.35], [65, -40, 1.45], [70, 18, 1.3], [58, 62, 1.5],
      [-20, -68, 1.4], [25, -70, 1.5], [0, -76, 1.6], [-32, 68, 1.35], [30, 70, 1.45],
    ];
    const trunkInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.95, 3.4, 0.95),
      new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.9 }),
      treeCoords.length,
    );
    trunkInst.castShadow = true;
    const crown1Inst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(3.2, 2.0, 3.2),
      new THREE.MeshStandardMaterial({ map: this.textures.leaf, roughness: 0.82 }),
      treeCoords.length,
    );
    crown1Inst.castShadow = true;
    const crown2Inst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.1, 1.4, 2.1),
      new THREE.MeshStandardMaterial({ map: this.textures.leaf, roughness: 0.78 }),
      treeCoords.length,
    );
    const leafTint = new THREE.Color();
    treeCoords.forEach(([tx, tz, sc], i) => {
      _dummy.position.set(tx, 1.7 * sc - (Math.abs(tx) > 46 || Math.abs(tz) > 46 ? 0.55 : 0), tz);
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      trunkInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.y += 2.2 * sc;
      _dummy.updateMatrix();
      crown1Inst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.y += 1.45 * sc;
      _dummy.updateMatrix();
      crown2Inst.setMatrixAt(i, _dummy.matrix);

      leafTint.setHSL(0.31 + ((i * 17) % 10) * 0.005, 0.55, 0.44 + ((i * 7) % 5) * 0.025);
      crown1Inst.setColorAt(i, leafTint);
      crown2Inst.setColorAt(i, leafTint.clone().offsetHSL(0, 0, 0.06));
    });
    [trunkInst, crown1Inst, crown2Inst].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      this.scene.add(m);
    });

    // Bunga voxel warna-warni (InstancedMesh)
    const flowerCount = 60;
    const flowerInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.36, 0.36, 0.36),
      new THREE.MeshStandardMaterial({ roughness: 0.5 }),
      flowerCount,
    );
    const flowerColors = ['#ef4444', '#facc15', '#ec4899', '#f97316', '#ffffff', '#a855f7'];
    let fi = 0;
    for (let k = 0; k < 200 && fi < flowerCount; k++) {
      const fx = Math.sin(k * 12.9898) * 38;
      const fz = Math.cos(k * 78.233) * 38;
      if (Math.abs(fx) < 16 && Math.abs(fz) < 24) continue;
      if (CITY_BUILDINGS.some((b) => Math.abs(fx - b.x) < b.width / 2 + 2 && Math.abs(fz - b.z) < b.depth / 2 + 2)) {
        continue;
      }
      _dummy.position.set(fx, 0.18, fz);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      flowerInst.setMatrixAt(fi, _dummy.matrix);
      flowerInst.setColorAt(fi, new THREE.Color(flowerColors[fi % flowerColors.length]));
      fi++;
    }
    flowerInst.count = fi;
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    flowerInst.computeBoundingSphere();
    this.scene.add(flowerInst);

    // 5. Matahari kotak & awan kotak bergerak
    const sun = new THREE.Mesh(
      new THREE.BoxGeometry(10, 10, 10),
      new THREE.MeshBasicMaterial({ color: '#fef08a' }),
    );
    sun.position.set(55, 78, -65);
    this.scene.add(sun);

    const cloudMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 });
    for (let i = 0; i < 14; i++) {
      const cw = 8 + (i % 4) * 5;
      const cd = 5 + (i % 3) * 3;
      const cloud = new THREE.Mesh(new THREE.BoxGeometry(cw, 1.8, cd), cloudMat);
      cloud.position.set(-80 + i * 13, 38 + (i % 3) * 4, -70 + ((i * 29) % 130));
      this.scene.add(cloud);
      this.clouds.push(cloud);
    }

    // 6. 9 Bangunan Wajib + NPC
    CITY_BUILDINGS.forEach((info, idx) => {
      const built = buildVoxelBuilding(info, this.textures);
      this.buildings.push(built);
      this.scene.add(built.group);

      const npc = createBuildingNpc(info, idx);
      this.npcs.push(npc);
      this.scene.add(npc.group);
    });
  }

  public applyQuality(q: GraphicsQuality) {
    this.quality = q;
    const dprCap = this.isSoftwareGl ? 1 : q === 'high' ? 2 : q === 'medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    const shadowsOn = !this.isSoftwareGl && q !== 'low';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.dirLight.castShadow = shadowsOn;
    const mapSize = q === 'high' ? 1024 : 512;
    if (this.dirLight.shadow.mapSize.width !== mapSize) {
      this.dirLight.shadow.mapSize.set(mapSize, mapSize);
      this.dirLight.shadow.map?.dispose();
      this.dirLight.shadow.map = null;
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  public setLocalSkin(skin: AvatarSkin) {
    this.localAvatar.setSkin(skin);
  }

  public triggerLocalEmote(emote: EmoteType) {
    this.localAvatar.setEmote(emote, Date.now());
  }

  public setJoystick(x: number, y: number) {
    this.joyX = x;
    this.joyY = y;
  }

  public setMobileSprint(sprint: boolean) {
    this.mobileSprint = sprint;
  }

  public setMobileJump(held: boolean) {
    if (held && !this.mobileJumpHeld) {
      this.jumpBufferTimer = 0.12;
    }
    this.mobileJumpHeld = held;
  }

  public teleportNearBuilding(buildingId: string) {
    const b = CITY_BUILDINGS.find((x) => x.id === buildingId);
    if (!b) return;
    let tx = b.doorX;
    let tz = b.doorZ;
    if (b.doorFacing === 'S') tz += 2.6;
    else if (b.doorFacing === 'N') tz -= 2.6;
    else if (b.doorFacing === 'E') tx += 2.6;
    else tx -= 2.6;
    this.playerX = tx;
    this.playerZ = tz;
    this.playerRotY = Math.atan2(b.x - tx, b.z - tz);
    this.camYaw = this.playerRotY;
  }

  public updateArenaDoorStatus(status: SessionStatus, missionsDone: number, minMisi: number) {
    const arenaB = this.buildings.find((b) => b.info.isArena);
    if (!arenaB?.statusSprite) return;
    let text = 'Gedung belum dibuka guru';
    let border = '#f59e0b';
    let color = '#fde68a';
    const remaining = Math.max(0, minMisi - missionsDone);

    if (status === 'idle') {
      text = 'Gedung belum dibuka guru';
      border = '#f59e0b';
      color = '#fde68a';
    } else if (status === 'lobby_open') {
      if (remaining > 0) {
        text = `Selesaikan ${remaining} misi lagi`;
        border = '#ef4444';
        color = '#fecaca';
      } else {
        text = 'TERBUKA · Tekan E / Masuk!';
        border = '#84cc16';
        color = '#d9f99d';
      }
    } else if (status === 'lobby_lock') {
      text = 'Lobby dikunci · Tunggu sesi baru';
      border = '#f97316';
      color = '#fed7aa';
    } else {
      text = 'Pertandingan sedang berlangsung';
      border = '#38bdf8';
      color = '#bae6fd';
    }

    if (text !== this.arenaDoorLastText) {
      this.arenaDoorLastText = text;
      updateArenaDoorSprite(arenaB.statusSprite, text, border, color);
    }
  }

  public syncRemotePlayers(players: CityPresence[], localUid: string) {
    const filtered = players
      .filter((p) => p.uid !== localUid && p.zone !== 'lobby' && Date.now() - (p.updatedAt || 0) < 20_000)
      .sort((a, b) => {
        const da = (a.x - this.playerX) ** 2 + (a.z - this.playerZ) ** 2;
        const db = (b.x - this.playerX) ** 2 + (b.z - this.playerZ) ** 2;
        return da - db;
      })
      .slice(0, MAX_REMOTE_AVATARS);

    const activeIds = new Set(filtered.map((p) => p.uid));
    for (const [uid, entry] of this.remoteAvatars.entries()) {
      if (!activeIds.has(uid)) {
        this.scene.remove(entry.rig.root);
        entry.rig.dispose();
        this.remoteAvatars.delete(uid);
      }
    }

    for (const p of filtered) {
      const skinHash = JSON.stringify(p.skin || {});
      const py = typeof p.y === 'number' ? p.y : 0;
      let entry = this.remoteAvatars.get(p.uid);
      if (!entry) {
        const rig = createVoxelAvatar(p.name || 'Siswa', p.skin);
        rig.root.position.set(p.x, py, p.z);
        rig.root.rotation.y = p.rotY || 0;
        this.scene.add(rig.root);
        entry = {
          rig,
          targetX: p.x,
          targetY: py,
          targetZ: p.z,
          targetRotY: p.rotY || 0,
          anim: p.anim || 'idle',
          skinHash,
        };
        this.remoteAvatars.set(p.uid, entry);
      } else {
        entry.targetX = p.x;
        entry.targetY = py;
        entry.targetZ = p.z;
        entry.targetRotY = p.rotY || 0;
        entry.anim = p.anim || 'idle';
        if (entry.skinHash !== skinHash && p.skin) {
          entry.rig.setSkin(p.skin);
          entry.skinHash = skinHash;
        }
      }
      if (p.emote && p.emoteAt) {
        entry.rig.setEmote(p.emote, p.emoteAt);
      }
    }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const code = e.code;
    if (code === 'Space') {
      e.preventDefault();
      if (!this.keys.has('Space')) {
        this.jumpBufferTimer = 0.12;
      }
    }
    this.keys.add(code);
    if (code === 'KeyE' || code === 'Enter') {
      this.callbacks.onInteractKey();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.activeCamPointerId !== null) return;
    this.activeCamPointerId = e.pointerId;
    this.isDraggingCam = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDraggingCam || e.pointerId !== this.activeCamPointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.0065;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, 0.14, 0.92);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.pointerId === this.activeCamPointerId) {
      this.isDraggingCam = false;
      this.activeCamPointerId = null;
    }
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private resolveCollisions(nx: number, nz: number): [number, number] {
    let x = THREE.MathUtils.clamp(nx, -WORLD_LIMIT, WORLD_LIMIT);
    let z = THREE.MathUtils.clamp(nz, -WORLD_LIMIT, WORLD_LIMIT);
    const r = 0.55;

    // Kolam tengah
    if (x > -4.3 - r && x < 4.3 + r && z > 8.2 - r && z < 14.8 + r) {
      const dx = Math.min(Math.abs(x - (-4.3 - r)), Math.abs(x - (4.3 + r)));
      const dz = Math.min(Math.abs(z - (8.2 - r)), Math.abs(z - (14.8 + r)));
      if (dx < dz) x = x < 0 ? -4.3 - r : 4.3 + r;
      else z = z < 11.5 ? 8.2 - r : 14.8 + r;
    }

    // Semua bangunan
    for (const b of this.buildings) {
      const minX = b.box.minX - r;
      const maxX = b.box.maxX + r;
      const minZ = b.box.minZ - r;
      const maxZ = b.box.maxZ + r;
      if (x > minX && x < maxX && z > minZ && z < maxZ) {
        const dl = Math.abs(x - minX);
        const dr = Math.abs(maxX - x);
        const dt = Math.abs(z - minZ);
        const db = Math.abs(maxZ - z);
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) x = minX;
        else if (m === dr) x = maxX;
        else if (m === dt) z = minZ;
        else z = maxZ;
      }
    }
    return [x, z];
  }

  private isInsideAnyBuilding(x: number, z: number): boolean {
    for (const b of this.buildings) {
      if (x > b.box.minX - 0.2 && x < b.box.maxX + 0.2 && z > b.box.minZ - 0.2 && z < b.box.maxZ + 0.2) {
        return true;
      }
    }
    return false;
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.08, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const elapsed = now * 0.001;

    // Auto-downgrade FPS monitor (skip on software WebGL)
    if (!this.isSoftwareGl && this.quality !== 'low') {
      this.fpsFrames++;
      this.fpsAccum += dt;
      if (this.fpsAccum >= 2.0) {
        const fps = this.fpsFrames / this.fpsAccum;
        this.fpsFrames = 0;
        this.fpsAccum = 0;
        if (fps < 28) {
          this.lowFpsStreak++;
          if (this.lowFpsStreak >= 2) {
            const next: GraphicsQuality = this.quality === 'high' ? 'medium' : 'low';
            this.applyQuality(next);
            this.callbacks.onAutoDowngradeQuality?.(next);
            this.lowFpsStreak = 0;
          }
        } else {
          this.lowFpsStreak = 0;
        }
      }
    }

    // Input movement relative to camera yaw
    let inX = this.joyX;
    let inY = this.joyY; // +1 forward
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inY += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inY -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;

    const len = Math.hypot(inX, inY);
    const isSprint =
      this.mobileSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const jumpHeld = this.mobileJumpHeld || this.keys.has('Space');

    // Fisika lompat MCPE (gravitasi, coyote time, jump buffer, & tahan untuk lompat beruntun)
    if (this.isGrounded) {
      this.coyoteTimer = 0.09;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if ((this.jumpBufferTimer > 0 || (jumpHeld && this.isGrounded)) && this.coyoteTimer > 0) {
      this.playerVy = 8.9;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      gameAudio.jump();
    }

    if (!this.isGrounded) {
      this.playerVy -= 24.5 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        if (this.playerVy < -3.5) {
          gameAudio.land();
        }
        this.playerVy = 0;
        this.isGrounded = true;
      }
    }

    let anim: 'idle' | 'walk' | 'run' | 'jump' = this.isGrounded ? 'idle' : 'jump';

    if (len > 0.08) {
      const nx = inX / Math.max(1, len);
      const ny = inY / Math.max(1, len);
      const forwardX = Math.sin(this.camYaw);
      const forwardZ = Math.cos(this.camYaw);
      const rightX = -Math.cos(this.camYaw);
      const rightZ = Math.sin(this.camYaw);
      const moveX = forwardX * ny + rightX * nx;
      const moveZ = forwardZ * ny + rightZ * nx;
      // Bonus kecepatan ringan saat sprint-jump ala MCPE!
      const baseSpeed = isSprint ? 12.2 : 7.6;
      const speed = !this.isGrounded && isSprint ? baseSpeed * 1.14 : baseSpeed;

      const [rx, rz] = this.resolveCollisions(
        this.playerX + moveX * speed * dt,
        this.playerZ + moveZ * speed * dt,
      );
      this.playerX = rx;
      this.playerZ = rz;

      const targetAngle = Math.atan2(moveX, moveZ);
      let diff = targetAngle - this.playerRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerRotY += diff * (1 - Math.exp(-12 * dt));

      if (this.isGrounded) {
        anim = isSprint ? 'run' : 'walk';
        const stepInterval = isSprint ? 240 : 370;
        if (now - this.lastStepSound > stepInterval) {
          this.lastStepSound = now;
          gameAudio.step();
        }
      }
    }

    this.localAvatar.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.localAvatar.root.rotation.y = this.playerRotY;
    this.localAvatar.animate(dt, anim, elapsed, 0, this.playerY);

    // Camera third-person behind player with smooth Y follow on jump & wall pull-in
    const maxDist = 8.4;
    let camDist = maxDist;
    const horiz = Math.cos(this.camPitch);
    const dirX = -Math.sin(this.camYaw) * horiz;
    const dirZ = -Math.cos(this.camYaw) * horiz;
    for (let d = 2.2; d <= maxDist; d += 0.6) {
      if (this.isInsideAnyBuilding(this.playerX + dirX * d, this.playerZ + dirZ * d)) {
        camDist = Math.max(2.2, d - 0.6);
        break;
      }
    }
    _camTarget.set(this.playerX, 1.9 + this.playerY * 0.65, this.playerZ);
    _camDesired.set(
      this.playerX + dirX * camDist,
      2.1 + this.playerY * 0.55 + Math.sin(this.camPitch) * camDist,
      this.playerZ + dirZ * camDist,
    );
    const camLerp = 1 - Math.exp(-12 * dt);
    this.camera.position.lerp(_camDesired, camLerp);
    this.camera.lookAt(_camTarget);

    // Animate clouds
    for (const c of this.clouds) {
      c.position.x += dt * 1.1;
      if (c.position.x > 95) c.position.x = -95;
    }

    // Animate door arrows & gentle neon (< 1.5 Hz)
    const neonPulse = 0.55 + Math.sin(elapsed * 4.2) * 0.35;
    for (const b of this.buildings) {
      b.marker.position.y = 5.1 + Math.sin(elapsed * 3.0 + b.info.x) * 0.32;
      b.marker.rotation.y += dt * 1.6;
      for (const nm of b.neonMeshes) {
        (nm.material as THREE.MeshStandardMaterial).emissiveIntensity = neonPulse;
      }
    }

    // Animate NPCs
    for (const npc of this.npcs) {
      npc.group.position.y = npc.baseY + Math.sin(elapsed * 2.4 + npc.phase) * 0.06;
    }

    // Interpolate remote avatars (including Y height when jumping!)
    const remLerp = 1 - Math.exp(-10 * dt);
    for (const entry of this.remoteAvatars.values()) {
      const root = entry.rig.root;
      root.position.x += (entry.targetX - root.position.x) * remLerp;
      root.position.y += (entry.targetY - root.position.y) * Math.min(1, remLerp * 1.35);
      root.position.z += (entry.targetZ - root.position.z) * remLerp;
      let rd = entry.targetRotY - root.rotation.y;
      while (rd > Math.PI) rd -= Math.PI * 2;
      while (rd < -Math.PI) rd += Math.PI * 2;
      root.rotation.y += rd * remLerp;
      const dist = _vec3.copy(root.position).distanceTo(this.camera.position);
      entry.rig.animate(dt, entry.anim, elapsed, dist, root.position.y);
    }

    // Check nearby building door
    let nearest: BuildingInfo | null = null;
    let nearestDist = 4.6;
    for (const b of this.buildings) {
      const dist = Math.hypot(this.playerX - b.info.doorX, this.playerZ - b.info.doorZ);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = b.info;
      }
    }
    const nextId = nearest?.id ?? null;
    if (nextId !== this.lastNearbyId) {
      this.lastNearbyId = nextId;
      this.callbacks.onNearbyBuilding(nearest);
    }

    // Send presence ~6 Hz (every 165ms)
    if (now - this.lastPresenceSent > 165) {
      this.lastPresenceSent = now;
      this.callbacks.onPresenceTick({
        x: Math.round(this.playerX * 100) / 100,
        y: Math.round(this.playerY * 100) / 100,
        z: Math.round(this.playerZ * 100) / 100,
        rotY: Math.round(this.playerRotY * 100) / 100,
        anim,
      });
    }

    // Minimap update ~12 Hz
    if (now - this.lastMinimapSent > 85) {
      this.lastMinimapSent = now;
      this.callbacks.onMinimapTick?.(this.playerX, this.playerZ, this.playerRotY);
    }

    this.renderer.render(this.scene, this.camera);
    scheduleNextFrame(this.renderer, this.isSoftwareGl, this.tick, (id, isTimeout) => {
      this.frameTimerId = id;
      this.frameIsTimeout = isTimeout;
    });
  };

  public dispose() {
    this.disposed = true;
    if (this.frameIsTimeout) clearTimeout(this.frameTimerId);
    else cancelAnimationFrame(this.frameTimerId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.localAvatar.dispose();
    for (const entry of this.remoteAvatars.values()) entry.rig.dispose();
    this.remoteAvatars.clear();
    this.textures.dispose();
    this.envTex?.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
