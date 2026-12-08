import * as THREE from 'three';
import type { AvatarSkin, EmoteType } from '../types';
import { createTextSprite } from './voxelTextures';

export const EMOTE_LABELS: Record<EmoteType, { label: string; icon: string }> = {
  salam: { label: 'Salam', icon: 'HALO!' },
  jempol: { label: 'Jempol', icon: 'MANTAP!' },
  semangat: { label: 'Semangat', icon: 'GAS!' },
  bingung: { label: 'Bingung', icon: '???' },
  tertawa: { label: 'Tertawa', icon: 'HAHA!' },
};

export interface VoxelAvatarRig {
  root: THREE.Group;
  detailGroup: THREE.Group;
  lodMesh: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  headGroup: THREE.Group;
  nameSprite: THREE.Sprite;
  emoteSprite: THREE.Sprite;
  emoteExpiresAt: number;
  setSkin: (skin: AvatarSkin) => void;
  setEmote: (emote: EmoteType | null | undefined, emoteAt?: number) => void;
  animate: (dt: number, state: 'idle' | 'walk' | 'run', time: number, distToCam?: number) => void;
  dispose: () => void;
}

export function createVoxelAvatar(name: string, initialSkin: AvatarSkin): VoxelAvatarRig {
  const root = new THREE.Group();
  const detailGroup = new THREE.Group();
  root.add(detailGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: initialSkin.skin, roughness: 0.78 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: initialSkin.shirt, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: initialSkin.pants, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: initialSkin.hair, roughness: 0.8 });
  const hatMat = new THREE.MeshStandardMaterial({ color: initialSkin.hatColor, roughness: 0.55 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.9 });

  // Ground contact shadow
  const shadowGeo = new THREE.CircleGeometry(0.52, 12);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  // Legs (pivot at hip y = 0.72)
  const legGeo = new THREE.BoxGeometry(0.28, 0.72, 0.28);
  legGeo.translate(0, -0.36, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.15, 0.72, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.15, 0.72, 0);
  rightLeg.castShadow = true;

  const shoeGeo = new THREE.BoxGeometry(0.3, 0.14, 0.34);
  const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
  lShoe.position.set(0, -0.66, 0.03);
  leftLeg.add(lShoe);
  const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rShoe.position.set(0, -0.66, 0.03);
  rightLeg.add(rShoe);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.34), shirtMat);
  torso.position.set(0, 1.08, 0);
  torso.castShadow = true;

  // Arms (pivot at shoulder y = 1.4)
  const armGeo = new THREE.BoxGeometry(0.22, 0.66, 0.24);
  armGeo.translate(0, -0.3, 0);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.43, 1.38, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.43, 1.38, 0);
  rightArm.castShadow = true;

  const handGeo = new THREE.BoxGeometry(0.21, 0.18, 0.23);
  const lHand = new THREE.Mesh(handGeo, skinMat);
  lHand.position.set(0, -0.56, 0);
  leftArm.add(lHand);
  const rHand = new THREE.Mesh(handGeo, skinMat);
  rHand.position.set(0, -0.56, 0);
  rightArm.add(rHand);

  // Head group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.72, 0);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Hair cap
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.6), hairMat);
  hairTop.position.set(0, 0.24, 0);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 0.14), hairMat);
  hairBack.position.set(0, 0.04, -0.25);
  headGroup.add(hairTop, hairBack);

  // Eyes (+Z is forward)
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const eyePupilMat = new THREE.MeshBasicMaterial({ color: '#111827' });
  for (const sx of [-0.13, 0.13]) {
    const ew = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.02), eyeWhiteMat);
    ew.position.set(sx, 0.02, 0.285);
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.025), eyePupilMat);
    ep.position.set(sx, 0.015, 0.29);
    headGroup.add(ew, ep);
  }
  const smile = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.04, 0.02),
    new THREE.MeshBasicMaterial({ color: '#7c2d12' }),
  );
  smile.position.set(0, -0.13, 0.285);
  headGroup.add(smile);

  // Hat container
  const hatGroup = new THREE.Group();
  headGroup.add(hatGroup);

  const buildHat = (hatType: AvatarSkin['hat']) => {
    while (hatGroup.children.length > 0) {
      const child = hatGroup.children[0] as THREE.Mesh;
      child.geometry.dispose();
      hatGroup.remove(child);
    }
    if (hatType === 'cap') {
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 0.64), hatMat);
      crown.position.set(0, 0.35, 0);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.34), hatMat);
      brim.position.set(0, 0.28, 0.36);
      hatGroup.add(crown, brim);
    } else if (hatType === 'beanie') {
      const dome = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.26, 0.64), hatMat);
      dome.position.set(0, 0.38, 0);
      const pom = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), hatMat);
      pom.position.set(0, 0.56, 0);
      hatGroup.add(dome, pom);
    } else if (hatType === 'bandana') {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.62), hatMat);
      band.position.set(0, 0.18, 0);
      hatGroup.add(band);
    } else if (hatType === 'crown') {
      const goldMat = new THREE.MeshStandardMaterial({
        color: '#facc15',
        metalness: 0.65,
        roughness: 0.25,
      });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.62), goldMat);
      base.position.set(0, 0.36, 0);
      hatGroup.add(base);
      for (const sx of [-0.22, 0, 0.22]) {
        const spike = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.12), goldMat);
        spike.position.set(sx, 0.48, 0.24);
        hatGroup.add(spike);
      }
    }
  };
  buildHat(initialSkin.hat);

  detailGroup.add(leftLeg, rightLeg, torso, leftArm, rightArm, headGroup);

  // Simplified LOD mesh for distant avatars (> 34 units)
  const lodMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 1.85, 0.45),
    shirtMat,
  );
  lodMesh.position.y = 0.925;
  lodMesh.visible = false;
  root.add(lodMesh);

  // Nametag billboard
  const nameSprite = createTextSprite(name, {
    bg: 'rgba(16, 22, 18, 0.8)',
    border: '#64748b',
    color: '#ffffff',
    fontSize: 30,
    scaleX: 2.4,
    scaleY: 0.48,
  });
  nameSprite.position.set(0, 2.52, 0);
  root.add(nameSprite);

  // Emote bubble sprite
  const emoteSprite = createTextSprite('HALO!', {
    bg: '#fef9c3',
    border: '#ca8a04',
    color: '#1f2937',
    fontSize: 38,
    scaleX: 2.0,
    scaleY: 0.56,
  });
  emoteSprite.position.set(0, 3.12, 0);
  emoteSprite.visible = false;
  root.add(emoteSprite);

  let lastEmoteAt = 0;
  let emoteExpiresAt = 0;

  const setSkin = (skin: AvatarSkin) => {
    skinMat.color.set(skin.skin);
    shirtMat.color.set(skin.shirt);
    pantsMat.color.set(skin.pants);
    hairMat.color.set(skin.hair);
    hatMat.color.set(skin.hatColor);
    buildHat(skin.hat);
  };

  const setEmote = (emote: EmoteType | null | undefined, emoteAt?: number) => {
    if (!emote || !emoteAt || emoteAt === lastEmoteAt) return;
    if (Date.now() - emoteAt > 4000) return;
    lastEmoteAt = emoteAt;
    emoteExpiresAt = Date.now() + 2600;
    const def = EMOTE_LABELS[emote];
    if (!def) return;
    const mat = emoteSprite.material as THREE.SpriteMaterial;
    const tex = mat.map as THREE.CanvasTexture;
    const canvas = tex.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(8, 8, canvas.width - 16, canvas.height - 16);
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
    ctx.fillStyle = '#18181b';
    ctx.font = '800 40px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.icon, canvas.width / 2, canvas.height / 2 + 2);
    tex.needsUpdate = true;
    emoteSprite.visible = true;
  };

  const animate = (dt: number, state: 'idle' | 'walk' | 'run', time: number, distToCam = 0) => {
    const useLod = distToCam > 34;
    detailGroup.visible = !useLod;
    lodMesh.visible = useLod;

    if (!useLod) {
      if (state === 'idle') {
        const damp = 1 - Math.exp(-10 * dt);
        leftLeg.rotation.x += (0 - leftLeg.rotation.x) * damp;
        rightLeg.rotation.x += (0 - rightLeg.rotation.x) * damp;
        leftArm.rotation.x += (0 - leftArm.rotation.x) * damp;
        rightArm.rotation.x += (0 - rightArm.rotation.x) * damp;
        headGroup.position.y = 1.72 + Math.sin(time * 2.2) * 0.025;
      } else {
        const freq = state === 'run' ? 12 : 7.5;
        const amp = state === 'run' ? 0.85 : 0.55;
        const swing = Math.sin(time * freq) * amp;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.85;
        rightArm.rotation.x = swing * 0.85;
        headGroup.position.y = 1.72 + Math.abs(Math.sin(time * freq)) * 0.05;
      }
    }

    if (emoteSprite.visible) {
      if (Date.now() > emoteExpiresAt) {
        emoteSprite.visible = false;
      } else {
        emoteSprite.position.y = 3.12 + Math.sin(time * 6) * 0.08;
      }
    }
  };

  const dispose = () => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry.dispose();
        const m = (obj as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m.dispose();
      } else if ((obj as THREE.Sprite).isSprite) {
        const sm = (obj as THREE.Sprite).material;
        sm.map?.dispose();
        sm.dispose();
      }
    });
  };

  return {
    root,
    detailGroup,
    lodMesh,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    headGroup,
    nameSprite,
    emoteSprite,
    emoteExpiresAt,
    setSkin,
    setEmote,
    animate,
    dispose,
  };
}
