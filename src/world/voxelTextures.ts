import * as THREE from 'three';

let cachedIsSoftwareGl: boolean | null = null;

export function detectSoftwareWebGL(): boolean {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedIsSoftwareGl;
  } catch {
    cachedIsSoftwareGl = false;
    return false;
  }
}

export function scheduleNextFrame(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  cb: () => void,
  setTimer: (id: number, isTimeout: boolean) => void,
): void {
  if (!isSoftwareGl) {
    setTimer(requestAnimationFrame(cb), false);
    return;
  }
  const gl = renderer.getContext() as WebGL2RenderingContext | null;
  if (!gl || typeof gl.fenceSync !== 'function') {
    setTimer(window.setTimeout(cb, 80), true);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
    if (state === gl.UNSIGNALED) {
      setTimer(window.setTimeout(poll, 5), true);
    } else {
      if (sync) gl.deleteSync(sync);
      setTimer(window.setTimeout(cb, 80), true);
    }
  };
  setTimer(window.setTimeout(poll, 5), true);
}

// Seeded deterministic PRNG for sharp 16x16 pixel textures
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function make16x16Texture(
  draw: (ctx: CanvasRenderingContext2D, rng: () => number) => void,
  seed: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, mulberry32(seed));

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface VoxelTexturePack {
  grass: THREE.CanvasTexture;
  grassArena: THREE.CanvasTexture;
  dirt: THREE.CanvasTexture;
  road: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  leaf: THREE.CanvasTexture;
  brick: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  plaster: THREE.CanvasTexture;
  glass: THREE.CanvasTexture;
  arcadeFloor: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  retroScreen: THREE.CanvasTexture;
  dispose: () => void;
}

export function createVoxelTexturePack(): VoxelTexturePack {
  const grass = make16x16Texture((ctx, rng) => {
    const palette = ['#5ea43d', '#559636', '#67b144', '#4e8c31', '#6fb94c'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }, 101);

  const grassArena = make16x16Texture((ctx, rng) => {
    const palette = ['#66ad44', '#5fa33e', '#6db64a', '#579838'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const edge = x === 0 || y === 0;
        ctx.fillStyle = edge ? '#4d8a31' : palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }, 102);

  const dirt = make16x16Texture((ctx, rng) => {
    const palette = ['#8b5e3c', '#7c5333', '#996a46', '#6e472b'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }, 103);

  const road = make16x16Texture((ctx, rng) => {
    const palette = ['#4b5563', '#444e5b', '#525d6c', '#3d4652'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // subtle cobblestone seam
    ctx.fillStyle = '#363e49';
    ctx.fillRect(0, 7, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(7, 0, 1, 8);
    ctx.fillRect(15, 8, 1, 8);
  }, 104);

  const sidewalk = make16x16Texture((ctx, rng) => {
    const palette = ['#cbd5c0', '#c0cbb5', '#d5decb', '#b4bfa9'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = x === 0 || y === 0 || x === 8 || y === 8;
        ctx.fillStyle = border ? '#9ba692' : palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }, 105);

  const wood = make16x16Texture((ctx, rng) => {
    const palette = ['#6d4c31', '#5f4027', '#7b583a', '#523620'];
    for (let x = 0; x < 16; x++) {
      const col = palette[Math.floor(rng() * palette.length)];
      for (let y = 0; y < 16; y++) {
        ctx.fillStyle = rng() < 0.25 ? palette[Math.floor(rng() * palette.length)] : col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }, 106);

  const leaf = make16x16Texture((ctx, rng) => {
    const palette = ['#2d7a31', '#398e3d', '#246627', '#45a049', '#1e5721'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }, 107);

  const brick = make16x16Texture((ctx, rng) => {
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(0, 0, 16, 16);
    const palette = ['#b85a47', '#a94f3d', '#c56552', '#9e4736'];
    for (let row = 0; row < 4; row++) {
      const offset = row % 2 === 0 ? 0 : 4;
      for (let bx = -4; bx < 16; bx += 8) {
        ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(bx + offset, row * 4, 7, 3);
      }
    }
  }, 108);

  const stone = make16x16Texture((ctx, rng) => {
    const palette = ['#7b858d', '#6d7780', '#8b959e', '#616a72'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#555d64';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
  }, 109);

  const plaster = make16x16Texture((ctx, rng) => {
    const palette = ['#f4f4ee', '#ecece4', '#fafaf5', '#e4e4db'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }, 110);

  const glass = make16x16Texture((ctx) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(2, 2, 4, 4);
    ctx.fillRect(3, 6, 2, 2);
    ctx.fillRect(10, 10, 3, 3);
    ctx.fillStyle = '#334155';
    ctx.fillRect(7, 1, 2, 14);
    ctx.fillRect(1, 7, 14, 2);
  }, 111);

  const arcadeFloor = make16x16Texture((ctx) => {
    ctx.fillStyle = '#183a1d';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#24592c';
    ctx.fillRect(0, 0, 8, 8);
    ctx.fillRect(8, 8, 8, 8);
    ctx.fillStyle = '#357a3f';
    ctx.fillRect(1, 1, 6, 6);
    ctx.fillRect(9, 9, 6, 6);
    ctx.fillStyle = '#102714';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
  }, 112);

  const water = make16x16Texture((ctx, rng) => {
    const palette = ['#2b82c9', '#2575b8', '#3390db', '#46a0e6'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#8fd3ff';
    ctx.fillRect(2, 4, 5, 1);
    ctx.fillRect(9, 11, 4, 1);
  }, 113);

  // Layar ponsel jadul hijau pixel generik (tanpa logo merek)
  const retroScreen = make16x16Texture((ctx) => {
    ctx.fillStyle = '#8bac0f';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#9bbc0f';
    for (let y = 0; y < 16; y += 2) {
      ctx.fillRect(0, y, 16, 1);
    }
    // Pixel snake silhouette
    ctx.fillStyle = '#0f380f';
    ctx.fillRect(2, 10, 6, 2);
    ctx.fillRect(6, 6, 2, 4);
    ctx.fillRect(6, 6, 5, 2);
    // Pixel apple
    ctx.fillStyle = '#306230';
    ctx.fillRect(12, 4, 2, 2);
  }, 114);

  const all = [
    grass,
    grassArena,
    dirt,
    road,
    sidewalk,
    wood,
    leaf,
    brick,
    stone,
    plaster,
    glass,
    arcadeFloor,
    water,
    retroScreen,
  ];

  return {
    grass,
    grassArena,
    dirt,
    road,
    sidewalk,
    wood,
    leaf,
    brick,
    stone,
    plaster,
    glass,
    arcadeFloor,
    water,
    retroScreen,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}

export function createTextSprite(
  text: string,
  options?: {
    bg?: string;
    border?: string;
    color?: string;
    fontSize?: number;
    scaleX?: number;
    scaleY?: number;
    subtext?: string;
  },
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = options?.subtext ? 128 : 96;
  const ctx = canvas.getContext('2d')!;
  const bg = options?.bg ?? 'rgba(16, 22, 18, 0.88)';
  const border = options?.border ?? '#5ea43d';
  const color = options?.color ?? '#ffffff';

  ctx.fillStyle = bg;
  ctx.fillRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = options?.fontSize ?? 34;
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  if (options?.subtext) {
    ctx.fillText(text, canvas.width / 2, 48, canvas.width - 40);
    ctx.font = `700 22px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#c8f7c5';
    ctx.fillText(options.subtext, canvas.width / 2, 88, canvas.width - 40);
  } else {
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2, canvas.width - 40);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(options?.scaleX ?? 4.8, options?.scaleY ?? (options?.subtext ? 1.25 : 0.9), 1);
  sprite.renderOrder = 5;
  return sprite;
}
