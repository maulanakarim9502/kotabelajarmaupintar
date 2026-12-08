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

export type AvatarAnimState = 'idle' | 'walk' | 'run' | 'jump';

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
  setShowLabel: (show: boolean) => void;
  animate: (
    dt: number,
    state: AvatarAnimState,
    time: number,
    distToCam?: number,
    heightY?: number,
  ) => void;
  dispose: () => void;
}

function clearGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0] as THREE.Mesh;
    if (child.geometry) child.geometry.dispose();
    if (child.material && child.userData.ownMat) {
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }
    group.remove(child);
  }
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
  const shoeMat = new THREE.MeshStandardMaterial({
    color: initialSkin.shoeColor || '#1f2937',
    roughness: 0.88,
  });
  const capePivot = new THREE.Group();

  // Ground contact shadow (stays projected onto ground even when jumping!)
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

  const shoeGeo = new THREE.BoxGeometry(0.3, 0.16, 0.35);
  const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
  lShoe.position.set(0, -0.65, 0.03);
  leftLeg.add(lShoe);
  const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rShoe.position.set(0, -0.65, 0.03);
  rightLeg.add(rShoe);

  // Torso + detail container (stripes, hoodie pocket, SMP tie/badge)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.34), shirtMat);
  torso.position.set(0, 1.08, 0);
  torso.castShadow = true;
  const torsoDetailGroup = new THREE.Group();
  torso.add(torsoDetailGroup);

  // Back/neck accessory container
  const bodyAccGroup = new THREE.Group();
  detailGroup.add(bodyAccGroup);
  capePivot.position.set(0, 1.4, -0.18);
  detailGroup.add(capePivot);

  // Arms (pivot at shoulder y = 1.38)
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

  // Hair dynamic container
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  // Head accessory container (glasses)
  const headAccGroup = new THREE.Group();
  headGroup.add(headAccGroup);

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

  const buildHair = (style: AvatarSkin['hairStyle'] = 'short') => {
    clearGroup(hairGroup);
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.6), hairMat);
    hairTop.position.set(0, 0.24, 0);
    hairGroup.add(hairTop);

    const hairBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, style === 'long' ? 0.78 : style === 'bob' ? 0.56 : 0.42, 0.14),
      hairMat,
    );
    hairBack.position.set(0, style === 'long' ? -0.14 : style === 'bob' ? -0.02 : 0.04, -0.25);
    hairGroup.add(hairBack);

    if (style === 'spiky') {
      for (const sx of [-0.16, 0, 0.16]) {
        const spike = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.14), hairMat);
        spike.position.set(sx, 0.36, 0.16);
        spike.rotation.x = 0.25;
        hairGroup.add(spike);
      }
      const backSpike = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.16), hairMat);
      backSpike.position.set(0, 0.35, -0.08);
      hairGroup.add(backSpike);
    } else if (style === 'bob' || style === 'long') {
      const sideH = style === 'long' ? 0.72 : 0.48;
      const sideY = style === 'long' ? -0.1 : 0.0;
      for (const sx of [-0.28, 0.28]) {
        const side = new THREE.Mesh(new THREE.BoxGeometry(0.1, sideH, 0.44), hairMat);
        side.position.set(sx, sideY, -0.04);
        hairGroup.add(side);
      }
      const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.08), hairMat);
      bangs.position.set(0, 0.19, 0.27);
      hairGroup.add(bangs);
    }
  };

  const buildShirtDetail = (style: AvatarSkin['shirtStyle'] = 'plain') => {
    clearGroup(torsoDetailGroup);
    if (style === 'striped') {
      const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 });
      for (const sy of [-0.18, 0.02, 0.2]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.07, 0.36), m);
        stripe.position.y = sy;
        stripe.userData.ownMat = true;
        torsoDetailGroup.add(stripe);
      }
    } else if (style === 'hoodie') {
      const pocketMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85, transparent: true, opacity: 0.28 });
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.04), pocketMat);
      pocket.position.set(0, -0.18, 0.18);
      pocket.userData.ownMat = true;
      const cordMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
      const cL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), cordMat);
      cL.position.set(-0.08, 0.2, 0.18);
      cL.userData.ownMat = true;
      const cR = cL.clone();
      cR.position.x = 0.08;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.22), shirtMat);
      hood.position.set(0, 0.3, -0.2);
      torsoDetailGroup.add(pocket, cL, cR, hood);
    } else if (style === 'uniform') {
      // Dasi biru SMP + saku + logo kecil
      const tieMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.55 });
      const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.05), tieMat);
      tieKnot.position.set(0, 0.28, 0.175);
      tieKnot.userData.ownMat = true;
      const tieBody = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.04), tieMat);
      tieBody.position.set(0, 0.07, 0.175);
      const beltMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.6 });
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.36), beltMat);
      belt.position.set(0, -0.32, 0);
      belt.userData.ownMat = true;
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.1, 0.03),
        new THREE.MeshBasicMaterial({ color: '#facc15' }),
      );
      badge.position.set(0.18, 0.14, 0.18);
      badge.userData.ownMat = true;
      torsoDetailGroup.add(tieKnot, tieBody, belt, badge);
    }
  };

  const buildAccessory = (acc: AvatarSkin['accessory'] = 'none') => {
    clearGroup(headAccGroup);
    clearGroup(bodyAccGroup);
    clearGroup(capePivot);

    if (acc === 'glasses') {
      const frameMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3, metalness: 0.4 });
      const lensMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.45, roughness: 0.1 });
      for (const sx of [-0.14, 0.14]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.04), frameMat);
        frame.position.set(sx, 0.02, 0.3);
        frame.userData.ownMat = true;
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.045), lensMat);
        lens.position.set(sx, 0.02, 0.302);
        lens.userData.ownMat = true;
        headAccGroup.add(frame, lens);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.04), frameMat);
      bridge.position.set(0, 0.03, 0.3);
      headAccGroup.add(bridge);
    } else if (acc === 'backpack') {
      const packMat = new THREE.MeshStandardMaterial({ color: hatMat.color.getHex(), roughness: 0.65 });
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.54, 0.24), packMat);
      pack.position.set(0, 1.1, -0.29);
      pack.castShadow = true;
      pack.userData.ownMat = true;
      const pocket = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.22, 0.08),
        new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.5 }),
      );
      pocket.position.set(0, 0.96, -0.43);
      pocket.userData.ownMat = true;
      bodyAccGroup.add(pack, pocket);
    } else if (acc === 'scarf') {
      const scMat = new THREE.MeshStandardMaterial({ color: hatMat.color.getHex(), roughness: 0.85 });
      const ring = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.42), scMat);
      ring.position.set(0, 1.44, 0);
      ring.userData.ownMat = true;
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.08), scMat);
      tail.position.set(0.16, 1.24, 0.2);
      bodyAccGroup.add(ring, tail);
    } else if (acc === 'cape') {
      const capeMat = new THREE.MeshStandardMaterial({ color: hatMat.color.getHex(), roughness: 0.55 });
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.92, 0.06), capeMat);
      cloth.position.set(0, -0.46, -0.04);
      cloth.castShadow = true;
      cloth.userData.ownMat = true;
      capePivot.add(cloth);
    }
  };

  const buildHat = (hatType: AvatarSkin['hat']) => {
    clearGroup(hatGroup);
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
      base.userData.ownMat = true;
      hatGroup.add(base);
      for (const sx of [-0.22, 0, 0.22]) {
        const spike = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.12), goldMat);
        spike.position.set(sx, 0.48, 0.24);
        hatGroup.add(spike);
      }
    }
  };

  buildHair(initialSkin.hairStyle || 'short');
  buildShirtDetail(initialSkin.shirtStyle || 'plain');
  buildHat(initialSkin.hat);
  buildAccessory(initialSkin.accessory || 'none');

  detailGroup.add(leftLeg, rightLeg, torso, leftArm, rightArm, headGroup);

  // Simplified LOD mesh for distant avatars (> 34 units)
  const lodMesh = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.85, 0.45), shirtMat);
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
    shoeMat.color.set(skin.shoeColor || '#1f2937');
    buildHair(skin.hairStyle || 'short');
    buildShirtDetail(skin.shirtStyle || 'plain');
    buildHat(skin.hat);
    buildAccessory(skin.accessory || 'none');
  };

  const setShowLabel = (show: boolean) => {
    nameSprite.visible = show;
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

  const animate = (
    dt: number,
    state: AvatarAnimState,
    time: number,
    distToCam = 0,
    heightY = 0,
  ) => {
    const useLod = distToCam > 34;
    detailGroup.visible = !useLod;
    lodMesh.visible = useLod;

    // Grounded shadow follows heightY so jumping has crisp depth perception
    contactShadow.position.y = Math.max(0.03 - heightY, -2.8);
    const shadowScale = Math.max(0.45, 1 - heightY * 0.24);
    contactShadow.scale.setScalar(shadowScale);
    shadowMat.opacity = Math.max(0.08, 0.28 - heightY * 0.08);

    const damp = 1 - Math.exp(-12 * dt);

    if (!useLod) {
      if (state === 'jump') {
        // Pose lompat MCPE: kaki sedikit terbuka/tekuk, tangan naik seimbang, jubah berkibar
        leftLeg.rotation.x += (0.42 - leftLeg.rotation.x) * damp;
        rightLeg.rotation.x += (-0.38 - rightLeg.rotation.x) * damp;
        leftArm.rotation.x += (-0.55 - leftArm.rotation.x) * damp;
        rightArm.rotation.x += (0.48 - rightArm.rotation.x) * damp;
        leftArm.rotation.z += (0.22 - leftArm.rotation.z) * damp;
        rightArm.rotation.z += (-0.22 - rightArm.rotation.z) * damp;
        headGroup.position.y = 1.74;
        capePivot.rotation.x += (0.65 - capePivot.rotation.x) * damp;
      } else if (state === 'idle') {
        leftLeg.rotation.x += (0 - leftLeg.rotation.x) * damp;
        rightLeg.rotation.x += (0 - rightLeg.rotation.x) * damp;
        leftArm.rotation.x += (0 - leftArm.rotation.x) * damp;
        rightArm.rotation.x += (0 - rightArm.rotation.x) * damp;
        leftArm.rotation.z += (0 - leftArm.rotation.z) * damp;
        rightArm.rotation.z += (0 - rightArm.rotation.z) * damp;
        headGroup.position.y = 1.72 + Math.sin(time * 2.2) * 0.025;
        capePivot.rotation.x += (0.08 + Math.sin(time * 1.8) * 0.04 - capePivot.rotation.x) * damp;
      } else {
        const freq = state === 'run' ? 12 : 7.5;
        const amp = state === 'run' ? 0.85 : 0.55;
        const swing = Math.sin(time * freq) * amp;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.85;
        rightArm.rotation.x = swing * 0.85;
        leftArm.rotation.z += (0 - leftArm.rotation.z) * damp;
        rightArm.rotation.z += (0 - rightArm.rotation.z) * damp;
        headGroup.position.y = 1.72 + Math.abs(Math.sin(time * freq)) * 0.05;
        const capeTarget = state === 'run' ? 0.58 + Math.sin(time * 12) * 0.08 : 0.28 + Math.sin(time * 7) * 0.05;
        capePivot.rotation.x += (capeTarget - capePivot.rotation.x) * damp;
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
    setShowLabel,
    animate,
    dispose,
  };
}
