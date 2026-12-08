import * as THREE from 'three';
import type { BuildingInfo } from '../types';
import { createTextSprite } from './voxelTextures';

export interface CityNpc {
  buildingId: string;
  group: THREE.Group;
  baseY: number;
  phase: number;
}

// Maskot cacing lucu buatan sendiri untuk Balai Informasi, dan penjaga blok di bangunan lain
export function createBuildingNpc(info: BuildingInfo, index: number): CityNpc {
  const group = new THREE.Group();
  let nx = info.doorX;
  let nz = info.doorZ;
  let rotY = 0;

  if (info.doorFacing === 'S') {
    nx += 2.2;
    nz += 0.5;
    rotY = 0;
  } else if (info.doorFacing === 'N') {
    nx -= 2.2;
    nz -= 0.5;
    rotY = Math.PI;
  } else if (info.doorFacing === 'E') {
    nx += 0.5;
    nz += 2.2;
    rotY = Math.PI / 2;
  } else {
    nx -= 0.5;
    nz -= 2.2;
    rotY = -Math.PI / 2;
  }

  group.position.set(nx, 0, nz);
  group.rotation.y = rotY;

  if (info.id === 'balai') {
    // Maskot cacing lucu "Caci Pemandu"
    const segColors = ['#16a34a', '#22c55e', '#4ade80', '#86efac'];
    const segPos: [number, number, number][] = [
      [0, 0.35, -0.8],
      [0, 0.45, -0.35],
      [0, 0.82, 0.02],
      [0, 1.32, 0.12],
    ];
    segPos.forEach(([x, y, z], i) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.62, 0.64),
        new THREE.MeshStandardMaterial({ color: segColors[i], roughness: 0.45 }),
      );
      m.position.set(x, y, z);
      m.castShadow = true;
      group.add(m);
    });
    // Mata besar lucu
    const eyeW = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const eyeB = new THREE.MeshBasicMaterial({ color: '#0f172a' });
    for (const sx of [-0.16, 0.16]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.04), eyeW);
      w.position.set(sx, 1.38, 0.46);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.05), eyeB);
      b.position.set(sx, 1.37, 0.47);
      group.add(w, b);
    }
    // Topi pemandu kuning
    const hat = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.16, 0.76),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.4 }),
    );
    hat.position.set(0, 1.72, 0.12);
    group.add(hat);
  } else {
    // NPC Penjaga bergaya voxel
    const shirtMat = new THREE.MeshStandardMaterial({ color: info.roofColor, roughness: 0.7 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#f1c27d', roughness: 0.75 });
    const accentMat = new THREE.MeshStandardMaterial({ color: info.accentColor, roughness: 0.5 });

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.7, 0.3), pantsMat);
    legs.position.y = 0.35;
    legs.castShadow = true;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.34), shirtMat);
    body.position.y = 1.06;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.54), skinMat);
    head.position.y = 1.7;
    head.castShadow = true;
    const hat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), accentMat);
    hat.position.y = 2.02;
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), eyeMat);
    eL.position.set(-0.12, 1.72, 0.28);
    const eR = eL.clone();
    eR.position.x = 0.12;
    group.add(legs, body, head, hat, eL, eR);
  }

  const tag = createTextSprite(info.npcName, {
    bg: 'rgba(20, 30, 24, 0.85)',
    border: '#facc15',
    color: '#fef08a',
    fontSize: 28,
    scaleX: 2.3,
    scaleY: 0.45,
  });
  tag.position.set(0, 2.48, 0);
  group.add(tag);

  return {
    buildingId: info.id,
    group,
    baseY: 0,
    phase: index * 0.9,
  };
}
