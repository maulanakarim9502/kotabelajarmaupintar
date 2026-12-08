import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { X, Shuffle, Check, RotateCw } from 'lucide-react';
import type { AvatarSkin } from '../types';
import {
  CHARACTER_OUTFIT_PRESETS,
  DEFAULT_SKIN,
  randomizeSkin,
  SKIN_PRESETS,
} from '../lib/auth';
import { createVoxelAvatar, type AvatarAnimState, type VoxelAvatarRig } from '../world/avatar';
import { detectSoftwareWebGL, scheduleNextFrame } from '../world/voxelTextures';
import { gameAudio } from '../lib/audio';

interface Props {
  playerName: string;
  initialSkin: AvatarSkin;
  onSave: (skin: AvatarSkin) => void;
  onClose: () => void;
}

type CustomTab = 'preset' | 'wajah' | 'baju' | 'aksesori';

export default function CharacterModal({ playerName, initialSkin, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<AvatarSkin>({ ...DEFAULT_SKIN, ...initialSkin });
  const [tab, setTab] = useState<CustomTab>('preset');
  const [previewAnim, setPreviewAnim] = useState<AvatarAnimState>('idle');

  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<VoxelAvatarRig | null>(null);
  const animRef = useRef<AvatarAnimState>('idle');
  const yawRef = useRef(0.35);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);

  animRef.current = previewAnim;

  // Live 3D rotating avatar preview
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const isSoft = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({ antialias: !isSoft, alpha: false });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoft ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    el.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.style.touchAction = 'none';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#192820');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      36,
      Math.max(1, el.clientWidth) / Math.max(1, el.clientHeight),
      0.1,
      40,
    );
    camera.position.set(0, 1.65, 4.7);
    camera.lookAt(0, 1.12, 0);

    scene.add(new THREE.HemisphereLight('#e6f7ff', '#2b4032', 1.0));
    const key = new THREE.DirectionalLight('#fff4d6', 1.5);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#93c5fd', 0.55);
    rim.position.set(-4, 3, -3);
    scene.add(rim);

    // Pedestal blok rumput + batu voxel
    const pedBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.28, 1.9),
      new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.85 }),
    );
    pedBase.position.y = -0.24;
    const pedTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 0.14, 1.72),
      new THREE.MeshStandardMaterial({ color: '#5ea43d', roughness: 0.85 }),
    );
    pedTop.position.y = -0.07;
    scene.add(pedBase, pedTop);

    const rig = createVoxelAvatar(playerName, draft);
    rig.setShowLabel(false);
    scene.add(rig.root);
    rigRef.current = rig;

    const resize = () => {
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    window.addEventListener('resize', resize);

    let disposed = false;
    let frameId = 0;
    let isTimeout = false;
    let last = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      const t = now * 0.001;

      if (!draggingRef.current) {
        yawRef.current += dt * 0.45;
      }
      rig.root.rotation.y = yawRef.current;

      const state = animRef.current;
      const jumpY = state === 'jump' ? Math.abs(Math.sin(t * 4.2)) * 0.72 : 0;
      rig.root.position.y = jumpY;
      rig.animate(dt, state, t, 0, jumpY);

      renderer.render(scene, camera);
      scheduleNextFrame(renderer, isSoft, tick, (id, to) => {
        frameId = id;
        isTimeout = to;
      });
    };
    tick();

    return () => {
      disposed = true;
      if (isTimeout) clearTimeout(frameId);
      else cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      rig.dispose();
      rigRef.current = null;
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerName]);

  useEffect(() => {
    rigRef.current?.setSkin(draft);
  }, [draft]);

  const setField = <K extends keyof AvatarSkin>(key: K, val: AvatarSkin[K]) => {
    gameAudio.click();
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-4xl voxel-panel p-4 sm:p-5 max-h-[92vh] flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#36493b]">
          <div>
            <h2 className="font-pixel text-xs sm:text-sm text-[#fde047]">KOSTUMISASI KARAKTER</h2>
            <p className="text-xs text-[#9cb09f] mt-0.5">
              Seret karakter 3D untuk memutar 360° · Perubahan langsung terlihat pemain lain
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="voxel-btn p-2 bg-[#334137] text-white"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Konten 2 Kolom */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-0 flex-1 overflow-y-auto md:overflow-hidden voxel-scroll">
          {/* Kiri: Preview 3D */}
          <div className="md:col-span-5 flex flex-col gap-2">
            <div
              ref={mountRef}
              onPointerDown={(e) => {
                draggingRef.current = true;
                lastXRef.current = e.clientX;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!draggingRef.current) return;
                const dx = e.clientX - lastXRef.current;
                lastXRef.current = e.clientX;
                yawRef.current += dx * 0.014;
              }}
              onPointerUp={() => {
                draggingRef.current = false;
              }}
              onPointerCancel={() => {
                draggingRef.current = false;
              }}
              className="w-full h-56 sm:h-64 md:flex-1 border-3 border-[#101612] bg-[#192820] relative overflow-hidden"
            >
              <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-[#c7d6c9]">
                <span className="flex items-center gap-1 bg-[#101612]/75 px-2 py-0.5">
                  <RotateCw className="w-3 h-3" /> Geser putar
                </span>
                <span className="bg-[#101612]/75 px-2 py-0.5 font-bold text-[#fde047]">
                  {playerName}
                </span>
              </div>
            </div>

            {/* Tombol Preview Pose Animasi */}
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'idle', label: 'Diam' },
                  { id: 'walk', label: 'Jalan' },
                  { id: 'run', label: 'Lari' },
                  { id: 'jump', label: 'Lompat' },
                ] as { id: AvatarAnimState; label: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    gameAudio.click();
                    setPreviewAnim(p.id);
                  }}
                  className={`voxel-btn py-1.5 text-[11px] font-bold ${
                    previewAnim === p.id
                      ? 'bg-[#0284c7] text-white'
                      : 'bg-[#2c3830] text-[#c7d6c9]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Kanan: Tab Pilihan Kostum */}
          <div className="md:col-span-7 flex flex-col gap-3 min-h-0">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'preset', label: 'Preset Cepat' },
                  { id: 'wajah', label: 'Wajah & Rambut' },
                  { id: 'baju', label: 'Baju & Celana' },
                  { id: 'aksesori', label: 'Topi & Aksesori' },
                ] as { id: CustomTab; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    gameAudio.click();
                    setTab(t.id);
                  }}
                  className={`voxel-btn px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                    tab === t.id ? 'bg-[#ca8a04] text-[#101612]' : 'bg-[#2c3830] text-[#dbe7dc]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto voxel-scroll pr-1 space-y-4 bg-[#161f19] border-2 border-[#324036] p-3.5">
              {tab === 'preset' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {CHARACTER_OUTFIT_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => {
                          gameAudio.click();
                          setDraft({ ...preset.skin });
                        }}
                        className="voxel-btn p-3 bg-[#243229] hover:bg-[#2d4033] text-left space-y-2"
                      >
                        <div className="flex gap-1">
                          <span
                            className="w-4 h-4 border border-black"
                            style={{ backgroundColor: preset.skin.skin }}
                          />
                          <span
                            className="w-4 h-4 border border-black"
                            style={{ backgroundColor: preset.skin.shirt }}
                          />
                          <span
                            className="w-4 h-4 border border-black"
                            style={{ backgroundColor: preset.skin.pants }}
                          />
                          <span
                            className="w-4 h-4 border border-black"
                            style={{ backgroundColor: preset.skin.hatColor }}
                          />
                        </div>
                        <div className="text-xs font-extrabold text-white">{preset.name}</div>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.click();
                      setDraft(randomizeSkin());
                    }}
                    className="voxel-btn w-full py-2.5 bg-[#0284c7] text-white text-xs font-extrabold flex items-center justify-center gap-2"
                  >
                    <Shuffle className="w-4 h-4" />
                    Acak Karakter Random
                  </button>
                </div>
              )}

              {tab === 'wajah' && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-white">Warna Kulit</div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_PRESETS.skins.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setField('skin', hex)}
                          className={`w-9 h-9 border-2 ${
                            draft.skin === hex ? 'border-[#facc15] scale-110' : 'border-[#101612]'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`Kulit ${hex}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-white">Model Rambut</div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_PRESETS.hairStyles.map((hs) => (
                        <button
                          key={hs.id}
                          type="button"
                          onClick={() => setField('hairStyle', hs.id)}
                          className={`voxel-btn px-3 py-1.5 text-xs font-bold ${
                            (draft.hairStyle || 'short') === hs.id
                              ? 'bg-[#2e7d32] text-white'
                              : 'bg-[#2c3830] text-[#dbe7dc]'
                          }`}
                        >
                          {hs.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-white">Warna Rambut</div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_PRESETS.hairs.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setField('hair', hex)}
                          className={`w-9 h-9 border-2 ${
                            draft.hair === hex ? 'border-[#facc15] scale-110' : 'border-[#101612]'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`Rambut ${hex}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'baju' && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-white">Gaya Baju</div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_PRESETS.shirtStyles.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setField('shirtStyle', st.id)}
                          className={`voxel-btn px-3 py-1.5 text-xs font-bold ${
                            (draft.shirtStyle || 'plain') === st.id
                              ? 'bg-[#2e7d32] text-white'
                              : 'bg-[#2c3830] text-[#dbe7dc]'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-white">Warna Baju</div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_PRESETS.shirts.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setField('shirt', hex)}
                          className={`w-8 h-8 border-2 ${
                            draft.shirt === hex ? 'border-[#facc15] scale-110' : 'border-[#101612]'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`Baju ${hex}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-white">Warna Celana</div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_PRESETS.pants.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setField('pants', hex)}
                          className={`w-8 h-8 border-2 ${
                            draft.pants === hex ? 'border-[#facc15] scale-110' : 'border-[#101612]'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`Celana ${hex}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-white">Warna Sepatu</div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_PRESETS.shoes.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setField('shoeColor', hex)}
                          className={`w-8 h-8 border-2 ${
                            (draft.shoeColor || '#1f2937') === hex
                              ? 'border-[#facc15] scale-110'
                              : 'border-[#101612]'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`Sepatu ${hex}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'aksesori' && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-white">Model Topi</div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_PRESETS.hats.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => setField('hat', h.id)}
                          className={`voxel-btn px-3 py-1.5 text-xs font-bold ${
                            draft.hat === h.id
                              ? 'bg-[#2e7d32] text-white'
                              : 'bg-[#2c3830] text-[#dbe7dc]'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-white">Aksesori</div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_PRESETS.accessories.map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => setField('accessory', acc.id)}
                          className={`voxel-btn px-3 py-1.5 text-xs font-bold ${
                            (draft.accessory || 'none') === acc.id
                              ? 'bg-[#2e7d32] text-white'
                              : 'bg-[#2c3830] text-[#dbe7dc]'
                          }`}
                        >
                          {acc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-white">
                      Warna Aksen (Topi / Ransel / Syal / Jubah)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_PRESETS.hatColors.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setField('hatColor', hex)}
                          className={`w-9 h-9 border-2 ${
                            draft.hatColor === hex
                              ? 'border-[#facc15] scale-110'
                              : 'border-[#101612]'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`Warna aksen ${hex}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer aksi */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#36493b]">
          <button
            type="button"
            onClick={onClose}
            className="voxel-btn px-4 py-2.5 bg-[#334137] text-white text-xs font-bold"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              gameAudio.correct();
              onSave(draft);
              onClose();
            }}
            className="voxel-btn px-6 py-2.5 bg-[#2e7d32] text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Simpan Karakter
          </button>
        </div>
      </div>
    </div>
  );
}
