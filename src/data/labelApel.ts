import type { QuestionTag } from '../types';

export interface AppleLabelDef {
  label: string;
  tag: QuestionTag;
}

export const PETA_LABEL_APEL: AppleLabelDef[] = [
  // tag "nutrien"
  { label: 'Karbohidrat', tag: 'nutrien' },
  { label: 'Protein', tag: 'nutrien' },
  { label: 'Lemak', tag: 'nutrien' },
  { label: 'Vitamin', tag: 'nutrien' },
  { label: 'Mineral', tag: 'nutrien' },
  { label: 'Air', tag: 'nutrien' },
  { label: 'Serat', tag: 'nutrien' },
  { label: 'Asam amino', tag: 'nutrien' },
  { label: 'Glukosa', tag: 'nutrien' },
  { label: 'Kalori', tag: 'nutrien' },
  // tag "mulut"
  { label: 'Amilase', tag: 'mulut' },
  { label: 'Pati', tag: 'mulut' },
  { label: 'Air liur', tag: 'mulut' },
  { label: 'Gigi', tag: 'mulut' },
  // tag "esofagus"
  { label: 'Peristalsis', tag: 'esofagus' },
  { label: 'Epiglotis', tag: 'esofagus' },
  // tag "lambung"
  { label: 'Pepsin', tag: 'lambung' },
  { label: 'HCl', tag: 'lambung' },
  { label: 'Asam lambung', tag: 'lambung' },
  // tag "usus_halus"
  { label: 'Empedu', tag: 'usus_halus' },
  { label: 'Lipase', tag: 'usus_halus' },
  { label: 'Protease', tag: 'usus_halus' },
  { label: 'Vili', tag: 'usus_halus' },
  { label: 'Pankreas', tag: 'usus_halus' },
  // tag "usus_besar"
  { label: 'Serap air', tag: 'usus_besar' },
  { label: 'Vitamin K', tag: 'usus_besar' },
  { label: 'Rektum', tag: 'usus_besar' },
  // tag "gangguan"
  { label: 'GERD', tag: 'gangguan' },
  { label: 'Maag/Borok', tag: 'gangguan' },
  { label: 'Celiac', tag: 'gangguan' },
  { label: 'Laktase', tag: 'gangguan' },
  { label: 'Sembelit', tag: 'gangguan' },
];

export function pickUniqueAppleLabels(count: number): AppleLabelDef[] {
  const result: AppleLabelDef[] = [];
  let pool = [...PETA_LABEL_APEL];
  const shuffle = (arr: AppleLabelDef[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  };
  shuffle(pool);
  while (result.length < count) {
    if (pool.length === 0) {
      pool = [...PETA_LABEL_APEL];
      shuffle(pool);
    }
    result.push(pool.pop()!);
  }
  return result;
}
