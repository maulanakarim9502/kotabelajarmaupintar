import * as THREE from 'three';
import type { BuildingInfo } from '../types';
import type { VoxelTexturePack } from './voxelTextures';
import { createTextSprite } from './voxelTextures';

// 9 bangunan wajib sesuai Bagian 5.1 dalam tata letak kota 6x6 blok (-44 s/d +44)
export const CITY_BUILDINGS: BuildingInfo[] = [
  {
    id: 'balai',
    missionId: 'm1',
    name: 'Balai Informasi',
    shortName: 'Balai Info',
    subtitle: 'Misi 1 · Tujuan & Peta Konsep',
    x: 0,
    z: -10,
    width: 10,
    depth: 8,
    height: 6,
    doorX: 0,
    doorZ: -4.2,
    doorFacing: 'S',
    color: '#e6e1d3',
    roofColor: '#2e7d32',
    accentColor: '#f59e0b',
    npcName: 'Caci Pemandu',
    npcRole: 'Maskot Kota Nutrisi',
    npcDialog: [
      'Halo penjelajah! Selamat datang di Kota Nutrisi!',
      'Di sini kamu bisa belajar tentang makanan, nutrisi, dan sistem pencernaan sebelum masuk ke Gedung Ular.',
      'Ayo mulai dari Balai Informasi untuk melihat Tujuan Pembelajaran dan Peta Konsep!',
    ],
  },
  {
    id: 'pasar',
    missionId: 'm2',
    name: 'Pasar Nutrisi',
    shortName: 'Pasar',
    subtitle: 'Misi 2 · Enam Kelompok Nutrien',
    x: -24,
    z: -12,
    width: 11,
    depth: 9,
    height: 5.5,
    doorX: -16.8,
    doorZ: -12,
    doorFacing: 'E',
    color: '#fef3c7',
    roofColor: '#d97706',
    accentColor: '#ea580c',
    npcName: 'Bu Sari',
    npcRole: 'Pedagang Pasar Nutrisi',
    npcDialog: [
      'Selamat datang di Pasar Nutrisi!',
      'Ada 10 bahan makanan segar di meja. Bantu aku menyortirnya ke 6 keranjang nutrien dalam 60 detik ya!',
      'Ingat: karbohidrat, protein, lemak, vitamin, mineral, dan air.',
    ],
  },
  {
    id: 'warung',
    missionId: 'm3',
    name: 'Warung Sarapan',
    shortName: 'Warung',
    subtitle: 'Misi 3 · Kalori Makanan',
    x: 24,
    z: -12,
    width: 10,
    depth: 9,
    height: 5.5,
    doorX: 17.2,
    doorZ: -12,
    doorFacing: 'W',
    color: '#ffedd5',
    roofColor: '#c2410c',
    accentColor: '#facc15',
    npcName: 'Pak Budi',
    npcRole: 'Koki Warung Sarapan',
    npcDialog: [
      'Lapar? Remaja butuh sekitar 2.000–2.500 kalori per hari untuk tumbuh dan belajar!',
      'Ayo racik menu sarapan sesuai target kalori yang diminta menggunakan data kalori per 100 gram.',
    ],
  },
  {
    id: 'dapur',
    missionId: 'm4',
    name: 'Dapur Isi Piringku',
    shortName: 'Dapur',
    subtitle: 'Misi 4 · Menyusun Piring',
    x: -24,
    z: 10,
    width: 10,
    depth: 9,
    height: 5.5,
    doorX: -17.2,
    doorZ: 10,
    doorFacing: 'E',
    color: '#dcfce7',
    roofColor: '#15803d',
    accentColor: '#ef4444',
    npcName: 'Chef Rina',
    npcRole: 'Ahli Gizi Dapur',
    npcDialog: [
      'Diet sehat artinya makan seimbang, bukan tidak makan!',
      'Susun Isi Piringku: separuh piring sayur & buah (sayur lebih banyak), separuh lagi makanan pokok & lauk (pokok lebih banyak), plus susu!',
    ],
  },
  {
    id: 'minimarket',
    missionId: 'm5',
    name: 'Minimarket Label Gizi',
    shortName: 'Minimarket',
    subtitle: 'Misi 5 · Informasi Nilai Gizi',
    x: 24,
    z: 10,
    width: 11,
    depth: 9,
    height: 5.5,
    doorX: 16.8,
    doorZ: 10,
    doorFacing: 'W',
    color: '#e0f2fe',
    roofColor: '#0284c7',
    accentColor: '#38bdf8',
    npcName: 'Kak Andi',
    npcRole: 'Penjaga Minimarket',
    npcDialog: [
      'Jangan hanya lihat kemasan yang menarik saat membeli camilan!',
      'Bandingkan tabel Informasi Nilai Gizi: perhatikan takaran saji, energi total, serta %AKG natrium, lemak jenuh, dan gula.',
    ],
  },
  {
    id: 'museum',
    missionId: 'm6',
    name: 'Museum Tubuh Manusia',
    shortName: 'Museum',
    subtitle: 'Misi 6 · Tur Organ Pencernaan',
    x: -24,
    z: 30,
    width: 12,
    depth: 9,
    height: 7,
    doorX: -16.2,
    doorZ: 30,
    doorFacing: 'E',
    color: '#f3e8ff',
    roofColor: '#7e22ce',
    accentColor: '#c084fc',
    npcName: 'Prof. Dini',
    npcRole: 'Kurator Museum',
    npcDialog: [
      'Tahukah kamu? Panjang sistem pencernaan dari mulut sampai rektum sekitar 9 meter!',
      'Masuklah ke tur saluran pencernaan melewati 7 stasiun organ dan kumpulkan semua Kartu Organ!',
    ],
  },
  {
    id: 'puskesmas',
    missionId: 'm7',
    name: 'Puskesmas Kota',
    shortName: 'Puskesmas',
    subtitle: 'Misi 7 · Gangguan Pencernaan',
    x: 24,
    z: 30,
    width: 11,
    depth: 9,
    height: 6,
    doorX: 16.8,
    doorZ: 30,
    doorFacing: 'W',
    color: '#f8fafc',
    roofColor: '#dc2626',
    accentColor: '#ef4444',
    npcName: 'dr. Maya',
    npcRole: 'Dokter Puskesmas',
    npcDialog: [
      'Hari ini ada 5 pasien datang dengan keluhan pencernaan.',
      'Bantu aku mencocokkan gejala ke nama gangguan dan cara pencegahan atau penanganan sederhananya!',
    ],
  },
  {
    id: 'lab',
    missionId: 'm8',
    name: 'Lab Rakit Pencernaan',
    shortName: 'Lab Enzim',
    subtitle: 'Misi 8 · Organ & Enzim',
    x: 0,
    z: 30,
    width: 11,
    depth: 9,
    height: 6.5,
    doorX: 0,
    doorZ: 23.6,
    doorFacing: 'N',
    color: '#e2e8f0',
    roofColor: '#0f766e',
    accentColor: '#14b8a6',
    npcName: 'Kak Reza',
    npcRole: 'Peneliti Lab Enzim',
    npcDialog: [
      'Siap menguji ketepatanmu di Lab Rakit Pencernaan?',
      'Susun urutan jalur makanan dari mulut sampai anus, lalu cocokkan enzim/zat dengan organ dan fungsinya!',
    ],
  },
  {
    id: 'gedung_ular',
    name: 'GEDUNG ULAR',
    shortName: 'Gedung Ular',
    subtitle: 'Arena Kompetitif · Rebutan Apel',
    x: 0,
    z: -31,
    width: 15,
    depth: 11,
    height: 11.5,
    doorX: 0,
    doorZ: -23.5,
    doorFacing: 'S',
    color: '#25312c',
    roofColor: '#16211c',
    accentColor: '#8bac0f',
    npcName: 'Wasit Pixel',
    npcRole: 'Penjaga Arena Ular',
    npcDialog: [
      'Inilah GEDUNG ULAR — pintu menuju Arena Rebutan Apel!',
      'Selesaikan jumlah misi minimal yang ditetapkan guru dan tunggu guru membuka gedung.',
      'Di arena, jumlah apel selalu lebih sedikit dari jumlah pemain. Siap bersaing?',
    ],
    isArena: true,
  },
];

export interface BuiltBuilding {
  info: BuildingInfo;
  group: THREE.Group;
  marker: THREE.Group;
  neonMeshes: THREE.Mesh[];
  statusSprite?: THREE.Sprite;
  box: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export function buildVoxelBuilding(
  info: BuildingInfo,
  textures: VoxelTexturePack,
): BuiltBuilding {
  const group = new THREE.Group();
  group.position.set(info.x, 0, info.z);
  const neonMeshes: THREE.Mesh[] = [];

  if (info.isArena) {
    // GEDUNG ULAR — fasad ponsel layar hijau jadul generik (tanpa logo merek!) + cacing raksasa melingkar di atap
    const bodyMat = new THREE.MeshStandardMaterial({
      color: '#2d3748',
      map: textures.stone,
      roughness: 0.72,
      metalness: 0.18,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#1a202c',
      roughness: 0.5,
      metalness: 0.35,
    });
    const screenMat = new THREE.MeshStandardMaterial({
      map: textures.retroScreen,
      emissive: new THREE.Color('#4a6e0a'),
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    const neonMat = new THREE.MeshStandardMaterial({
      color: '#9bbc0f',
      emissive: new THREE.Color('#84cc16'),
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });

    // Plinth dasar
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(info.width + 1.4, 0.8, info.depth + 1.4),
      trimMat,
    );
    plinth.position.y = 0.4;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Badan utama gedung
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(info.width, info.height, info.depth),
      bodyMat,
    );
    body.position.y = info.height / 2 + 0.6;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Bingkai atas & sudut (secondary silhouette)
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(info.width + 0.8, 1.0, info.depth + 0.8),
      trimMat,
    );
    cap.position.y = info.height + 1.1;
    cap.castShadow = true;
    group.add(cap);

    // Layar hijau pixel raksasa di fasad depan (+Z)
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(10.6, 6.2, 0.5), trimMat);
    bezel.position.set(0, 7.6, info.depth / 2 + 0.15);
    group.add(bezel);

    const screen = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.2, 0.2), screenMat);
    screen.position.set(0, 7.6, info.depth / 2 + 0.4);
    group.add(screen);

    // Tombol keypad ponsel jadul dekoratif di kanan-kiri pintu
    const keyGeo = new THREE.BoxGeometry(1.1, 0.65, 0.3);
    const keyMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.4, metalness: 0.2 });
    for (const side of [-1, 1]) {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
          const k = new THREE.Mesh(keyGeo, keyMat);
          k.position.set(side * (3.6 + c * 1.45), 1.8 + r * 0.95, info.depth / 2 + 0.2);
          group.add(k);
        }
      }
    }

    // Garis neon tepi (berkedip lambat < 2 Hz demi aksesibilitas)
    const leftNeon = new THREE.Mesh(new THREE.BoxGeometry(0.35, info.height, 0.35), neonMat);
    leftNeon.position.set(-info.width / 2 - 0.1, info.height / 2 + 0.6, info.depth / 2 + 0.1);
    const rightNeon = leftNeon.clone();
    rightNeon.position.x = info.width / 2 + 0.1;
    const topNeon = new THREE.Mesh(new THREE.BoxGeometry(info.width + 0.5, 0.35, 0.35), neonMat);
    topNeon.position.set(0, info.height + 0.6, info.depth / 2 + 0.25);
    group.add(leftNeon, rightNeon, topNeon);
    neonMeshes.push(leftNeon, rightNeon, topNeon);

    // Pintu masuk besar
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.8, 0.7), trimMat);
    doorFrame.position.set(0, 2.5, info.depth / 2 + 0.2);
    group.add(doorFrame);
    const doorInner = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 3.3, 0.2),
      new THREE.MeshStandardMaterial({
        color: '#0f380f',
        emissive: new THREE.Color('#306230'),
        emissiveIntensity: 0.7,
      }),
    );
    doorInner.position.set(0, 2.3, info.depth / 2 + 0.5);
    group.add(doorInner);

    // Cacing raksasa voxel melingkar di atap!
    const roofY = info.height + 2.2;
    const wormPath: [number, number, number][] = [
      [-5, 0, 2], [-3.8, 0, 3], [-2.5, 0, 3.2], [-1.2, 0, 3],
      [0.2, 0, 2.6], [1.6, 0, 2], [3, 0, 1.8], [4.2, 0, 0.9],
      [4.6, 0, -0.5], [4.2, 0, -1.9], [2.8, 0, -2.8], [1.4, 0, -3],
      [0, 0, -2.6], [-1.3, 0, -2], [-2.4, 0, -1.1], [-2.2, 0.9, 0.1],
      [-1.1, 1.8, 0.7], [0.2, 2.5, 1.2],
    ];
    const segGeo = new THREE.BoxGeometry(1.35, 1.35, 1.35);
    wormPath.forEach(([wx, wy, wz], idx) => {
      const t = idx / (wormPath.length - 1);
      const col = new THREE.Color().setHSL(0.32 - t * 0.08, 0.78, 0.36 + t * 0.14);
      const seg = new THREE.Mesh(
        segGeo,
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }),
      );
      seg.position.set(wx, roofY + wy, wz);
      seg.castShadow = true;
      group.add(seg);
      if (idx === wormPath.length - 1) {
        // Mata pixel cacing raksasa
        const eyeGeo = new THREE.BoxGeometry(0.28, 0.32, 0.15);
        const eyeWhite = new THREE.MeshStandardMaterial({ color: '#ffffff' });
        const eyePupil = new THREE.MeshStandardMaterial({ color: '#0f172a' });
        for (const sx of [-0.34, 0.34]) {
          const ew = new THREE.Mesh(eyeGeo, eyeWhite);
          ew.position.set(wx + sx, roofY + wy + 0.18, wz + 0.7);
          const ep = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.18), eyePupil);
          ep.position.set(wx + sx, roofY + wy + 0.16, wz + 0.74);
          group.add(ew, ep);
        }
      }
    });

    // Apel voxel raksasa di depan cacing atap
    const appleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.4, 1.4),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35 }),
    );
    appleMesh.position.set(2.4, roofY + 2.4, 1.7);
    appleMesh.castShadow = true;
    const stem = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.5, 0.25),
      new THREE.MeshStandardMaterial({ color: '#78350f' }),
    );
    stem.position.set(2.4, roofY + 3.3, 1.7);
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.22, 0.35),
      new THREE.MeshStandardMaterial({ color: '#22c55e' }),
    );
    leaf.position.set(2.75, roofY + 3.35, 1.7);
    group.add(appleMesh, stem, leaf);
  } else {
    // Bangunan misi voxel bertingkat (composite multi-part)
    const wallTex = info.id === 'pasar' || info.id === 'warung' ? textures.brick : textures.plaster;
    const wallMat = new THREE.MeshStandardMaterial({
      color: info.color,
      map: wallTex,
      roughness: 0.82,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: info.roofColor,
      map: textures.wood,
      roughness: 0.65,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: info.accentColor,
      roughness: 0.45,
      metalness: 0.12,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.stone,
      roughness: 0.9,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      map: textures.glass,
      roughness: 0.2,
      metalness: 0.25,
    });

    // Pondasi batu
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(info.width + 0.6, 0.6, info.depth + 0.6),
      stoneMat,
    );
    base.position.y = 0.3;
    base.receiveShadow = true;
    group.add(base);

    // Dinding utama
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(info.width, info.height, info.depth),
      wallMat,
    );
    walls.position.y = info.height / 2 + 0.6;
    walls.castShadow = true;
    walls.receiveShadow = true;
    group.add(walls);

    // Pilar sudut kayu/aksen
    const pillarGeo = new THREE.BoxGeometry(0.7, info.height + 0.2, 0.7);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const p = new THREE.Mesh(pillarGeo, accentMat);
        p.position.set(sx * (info.width / 2 - 0.15), info.height / 2 + 0.6, sz * (info.depth / 2 - 0.15));
        group.add(p);
      }
    }

    // Atap voxel bertingkat (2-3 tingkat)
    const roof1 = new THREE.Mesh(
      new THREE.BoxGeometry(info.width + 1.2, 0.8, info.depth + 1.2),
      roofMat,
    );
    roof1.position.y = info.height + 1.0;
    roof1.castShadow = true;
    group.add(roof1);

    const roof2 = new THREE.Mesh(
      new THREE.BoxGeometry(info.width - 1.2, 0.9, info.depth - 1.2),
      roofMat,
    );
    roof2.position.y = info.height + 1.85;
    roof2.castShadow = true;
    group.add(roof2);

    const roofTop = new THREE.Mesh(
      new THREE.BoxGeometry(info.width - 3.6, 0.7, info.depth - 3.6),
      accentMat,
    );
    roofTop.position.y = info.height + 2.6;
    group.add(roofTop);

    // Pintu & kanopi menghadap jalan
    const doorGroup = new THREE.Group();
    const doorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 3.0, 0.4),
      new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.75 }),
    );
    doorFrame.position.y = 2.1;
    const doorPanel = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 2.7, 0.45),
      new THREE.MeshStandardMaterial({ color: '#78350f', map: textures.wood, roughness: 0.7 }),
    );
    doorPanel.position.y = 1.95;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 1.5), accentMat);
    awning.position.set(0, 3.8, 0.65);
    awning.castShadow = true;
    doorGroup.add(doorFrame, doorPanel, awning);

    // Jendela di samping pintu
    const winGeo = new THREE.BoxGeometry(1.6, 1.6, 0.25);
    const wLeft = new THREE.Mesh(winGeo, glassMat);
    wLeft.position.set(-info.width * 0.3, 3.0, 0.1);
    const wRight = new THREE.Mesh(winGeo, glassMat);
    wRight.position.set(info.width * 0.3, 3.0, 0.1);

    if (info.doorFacing === 'S') {
      doorGroup.position.set(0, 0, info.depth / 2 + 0.05);
      wLeft.position.z = info.depth / 2 + 0.02;
      wRight.position.z = info.depth / 2 + 0.02;
      group.add(wLeft, wRight);
    } else if (info.doorFacing === 'N') {
      doorGroup.position.set(0, 0, -info.depth / 2 - 0.05);
      doorGroup.rotation.y = Math.PI;
      wLeft.position.z = -info.depth / 2 - 0.02;
      wRight.position.z = -info.depth / 2 - 0.02;
      group.add(wLeft, wRight);
    } else if (info.doorFacing === 'E') {
      doorGroup.position.set(info.width / 2 + 0.05, 0, 0);
      doorGroup.rotation.y = Math.PI / 2;
      const we1 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.6, 1.6), glassMat);
      we1.position.set(info.width / 2 + 0.02, 3.0, -2.7);
      const we2 = we1.clone();
      we2.position.z = 2.7;
      group.add(we1, we2);
    } else {
      doorGroup.position.set(-info.width / 2 - 0.05, 0, 0);
      doorGroup.rotation.y = -Math.PI / 2;
      const ww1 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.6, 1.6), glassMat);
      ww1.position.set(-info.width / 2 - 0.02, 3.0, -2.7);
      const ww2 = ww1.clone();
      ww2.position.z = 2.7;
      group.add(ww1, ww2);
    }
    group.add(doorGroup);

    // Palang merah khusus Puskesmas
    if (info.id === 'puskesmas') {
      const crossMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 });
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 2.2), crossMat);
      const cv = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.2, 0.7), crossMat);
      ch.position.set(-info.width / 2 - 0.15, info.height - 0.4, 0);
      cv.position.set(-info.width / 2 - 0.15, info.height - 0.4, 0);
      group.add(ch, cv);
    }
  }

  // Papan nama besar di atas gedung
  const sign = createTextSprite(info.name, {
    bg: info.isArena ? 'rgba(15, 56, 15, 0.94)' : 'rgba(16, 22, 18, 0.88)',
    border: info.isArena ? '#9bbc0f' : info.accentColor,
    color: info.isArena ? '#d9f99d' : '#ffffff',
    fontSize: info.isArena ? 40 : 30,
    subtext: info.subtitle,
    scaleX: info.isArena ? 8.5 : 6.4,
    scaleY: info.isArena ? 2.1 : 1.55,
  });
  sign.position.set(0, info.isArena ? info.height + 6.4 : info.height + 4.4, 0);
  group.add(sign);

  // Marker panah melayang di atas pintu
  const marker = new THREE.Group();
  const arrowMat = new THREE.MeshStandardMaterial({
    color: info.isArena ? '#9bbc0f' : '#facc15',
    emissive: new THREE.Color(info.isArena ? '#65a30d' : '#ca8a04'),
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.7, 0.35), arrowMat);
  shaft.position.y = 0.55;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.35, 0.85), arrowMat);
  head.position.y = 0.1;
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.42), arrowMat);
  tip.position.y = -0.2;
  marker.add(shaft, head, tip);
  marker.position.set(info.doorX - info.x, 5.1, info.doorZ - info.z);
  group.add(marker);

  // Status sprite khusus di depan pintu Gedung Ular
  let statusSprite: THREE.Sprite | undefined;
  if (info.isArena) {
    statusSprite = createTextSprite('Gedung belum dibuka guru', {
      bg: 'rgba(15, 23, 42, 0.92)',
      border: '#f59e0b',
      color: '#fde68a',
      fontSize: 26,
      scaleX: 6.2,
      scaleY: 1.05,
    });
    statusSprite.position.set(0, 4.7, info.depth / 2 + 1.4);
    group.add(statusSprite);
  }

  return {
    info,
    group,
    marker,
    neonMeshes,
    statusSprite,
    box: {
      minX: info.x - info.width / 2 - 0.5,
      maxX: info.x + info.width / 2 + 0.5,
      minZ: info.z - info.depth / 2 - 0.5,
      maxZ: info.z + info.depth / 2 + 0.5,
    },
  };
}

export function updateArenaDoorSprite(
  sprite: THREE.Sprite,
  text: string,
  borderColor: string,
  textColor: string,
): void {
  const mat = sprite.material as THREE.SpriteMaterial;
  const tex = mat.map as THREE.CanvasTexture | null;
  if (!tex) return;
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.fillRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1, canvas.width - 36);
  tex.needsUpdate = true;
}
