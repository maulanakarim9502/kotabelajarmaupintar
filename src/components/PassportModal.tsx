import { useState } from 'react';
import { X, Award, Palette, MapPin } from 'lucide-react';
import type { AvatarSkin, PlayerRecord } from '../types';
import { getCosmeticTitle, MISSIONS_META } from '../data/materi';
import { SKIN_PRESETS } from '../lib/auth';
import { CITY_BUILDINGS } from '../world/buildings';
import { gameAudio } from '../lib/audio';

interface Props {
  player: PlayerRecord;
  minMisi: number;
  onUpdateSkin: (skin: AvatarSkin) => void;
  onTeleportBuilding: (buildingId: string) => void;
  onClose: () => void;
}

export default function PassportModal({
  player,
  minMisi,
  onUpdateSkin,
  onTeleportBuilding,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'passport' | 'skin'>('passport');
  const [draftSkin, setDraftSkin] = useState<AvatarSkin>(player.skin);

  const doneCount = MISSIONS_META.filter((m) => player.progress?.[m.id]?.done).length;
  const title = getCosmeticTitle(player.xp || 0);

  const applySkinField = <K extends keyof AvatarSkin>(key: K, val: AvatarSkin[K]) => {
    const next = { ...draftSkin, [key]: val };
    setDraftSkin(next);
    onUpdateSkin(next);
    gameAudio.click();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl voxel-panel p-5 sm:p-6 space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#36493b]">
          <div>
            <h2 className="font-pixel text-sm text-[#fde047]">PASPOR BELAJAR</h2>
            <p className="text-xs text-[#b7c7b9] mt-1">
              {player.name} · Gelar: <strong className="text-[#86efac]">{title}</strong> ·{' '}
              <span className="font-mono-num text-white">{player.xp || 0} XP</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="voxel-btn p-2 bg-[#334137] text-white"
            aria-label="Tutup Paspor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab buttons */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('passport')}
            className={`voxel-btn px-4 py-2 text-xs font-bold flex items-center gap-1.5 ${
              tab === 'passport' ? 'bg-[#2e7d32] text-white' : 'bg-[#2c3830] text-[#c7d6c9]'
            }`}
          >
            <Award className="w-4 h-4" />
            Stempel Misi ({doneCount}/8)
          </button>
          <button
            type="button"
            onClick={() => setTab('skin')}
            className={`voxel-btn px-4 py-2 text-xs font-bold flex items-center gap-1.5 ${
              tab === 'skin' ? 'bg-[#0284c7] text-white' : 'bg-[#2c3830] text-[#c7d6c9]'
            }`}
          >
            <Palette className="w-4 h-4" />
            Ganti Skin Avatar
          </button>
        </div>

        {tab === 'passport' ? (
          <div className="space-y-3 overflow-y-auto voxel-scroll pr-1">
            <div className="p-3 bg-[#151c17] border-2 border-[#3a4a3f] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#d4e2d6]">
                Syarat masuk <strong>Gedung Ular</strong>:{' '}
                <strong className="font-mono-num text-[#fde047]">
                  {doneCount} / {minMisi} misi selesai
                </strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  onTeleportBuilding('gedung_ular');
                  onClose();
                }}
                className="voxel-btn px-3 py-1 bg-[#4d7c0f] text-white text-xs font-bold flex items-center gap-1"
              >
                <MapPin className="w-3.5 h-3.5" />
                Pergi ke Gedung Ular
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MISSIONS_META.map((m) => {
                const prog = player.progress?.[m.id];
                const bInfo = CITY_BUILDINGS.find((b) => b.missionId === m.id);
                return (
                  <div
                    key={m.id}
                    className={`p-3 border-2 flex flex-col justify-between gap-2 ${
                      prog?.done
                        ? 'bg-[#172b1d] border-[#22c55e]'
                        : 'bg-[#171f1a] border-[#36493b]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-[#9cb09f]">
                          Misi {m.number} · {m.building}
                        </div>
                        <div className="text-sm font-extrabold text-white">{m.title}</div>
                        <p className="text-xs text-[#c7d6c9] mt-0.5">{m.shortDesc}</p>
                      </div>
                      <span
                        className={`px-2 py-1 text-[10px] font-extrabold border border-[#101612] shrink-0 ${
                          prog?.done
                            ? 'bg-[#22c55e] text-[#052e16]'
                            : 'bg-[#2c3830] text-[#9cb09f]'
                        }`}
                      >
                        {prog?.done ? `✓ ${prog.score}` : 'BELUM'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#9cb09f] pt-1 border-t border-[#2c3b30]">
                      <span>+{m.xpReward} XP · {prog?.attempts || 0}x coba</span>
                      {bInfo && (
                        <button
                          type="button"
                          onClick={() => {
                            onTeleportBuilding(bInfo.id);
                            onClose();
                          }}
                          className="text-[#fde047] font-bold hover:underline flex items-center gap-1"
                        >
                          <MapPin className="w-3 h-3" />
                          Ke Pintu
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-[11px] text-[#9cb09f] pt-1">
              Tingkat Gelar XP: Cacing Kecil (0) · Pemburu Apel (250) · Ahli Gizi Junior (550) ·
              Profesor Usus (900)
            </div>
          </div>
        ) : (
          <div className="space-y-4 overflow-y-auto voxel-scroll pr-1">
            {[
              { label: 'Warna Baju', key: 'shirt' as const, list: SKIN_PRESETS.shirts },
              { label: 'Warna Celana', key: 'pants' as const, list: SKIN_PRESETS.pants },
              { label: 'Warna Rambut', key: 'hair' as const, list: SKIN_PRESETS.hairs },
              { label: 'Warna Kulit', key: 'skin' as const, list: SKIN_PRESETS.skins },
              { label: 'Warna Topi', key: 'hatColor' as const, list: SKIN_PRESETS.hatColors },
            ].map((row) => (
              <div key={row.key} className="space-y-1.5">
                <div className="text-xs font-bold text-white">{row.label}</div>
                <div className="flex flex-wrap gap-2">
                  {row.list.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => applySkinField(row.key, hex)}
                      className={`w-9 h-9 border-2 ${
                        draftSkin[row.key] === hex
                          ? 'border-[#facc15] scale-110'
                          : 'border-[#101612]'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`${row.label} ${hex}`}
                    />
                  ))}
                </div>
              </div>
            ))}

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-white">Model Topi</div>
              <div className="flex flex-wrap gap-2">
                {SKIN_PRESETS.hats.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => applySkinField('hat', h.id)}
                    className={`voxel-btn px-3 py-1.5 text-xs font-bold ${
                      draftSkin.hat === h.id
                        ? 'bg-[#ca8a04] text-[#101612]'
                        : 'bg-[#2c3830] text-white'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
