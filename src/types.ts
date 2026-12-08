export type UserRole = 'student' | 'teacher' | null;

export type SessionStatus =
  | 'idle'
  | 'lobby_open'
  | 'lobby_lock'
  | 'countdown'
  | 'round'
  | 'round_end'
  | 'finished';

export type Direction = 'U' | 'D' | 'L' | 'R';

export type GraphicsQuality = 'high' | 'medium' | 'low';

export type QuestionTag =
  | 'nutrien'
  | 'mulut'
  | 'esofagus'
  | 'lambung'
  | 'usus_halus'
  | 'usus_besar'
  | 'gangguan';

export type QuestionDifficulty = 'mudah' | 'sedang' | 'sulit';

export type EmoteType = 'salam' | 'jempol' | 'semangat' | 'bingung' | 'tertawa';

export interface AuthUser {
  uid: string;
  name: string;
  email: string;
  photo: string;
  sessionToken: string;
}

export interface AvatarSkin {
  shirt: string;
  pants: string;
  hair: string;
  skin: string;
  hat: 'none' | 'cap' | 'beanie' | 'crown' | 'bandana';
  hatColor: string;
  hairStyle?: 'short' | 'long' | 'spiky' | 'bob';
  shirtStyle?: 'plain' | 'striped' | 'hoodie' | 'uniform';
  accessory?: 'none' | 'glasses' | 'backpack' | 'scarf' | 'cape';
  shoeColor?: string;
}

export interface MissionProgress {
  done: boolean;
  score: number;
  attempts: number;
  finishedAt: number;
}

export interface QuizTagStat {
  ok: number;
  bad: number;
}

export interface PlayerRecord {
  uid: string;
  name: string;
  photo: string;
  email: string;
  role: UserRole;
  skin: AvatarSkin;
  xp: number;
  seenObjectives?: boolean;
  activeSessionToken?: string;
  progress: Record<string, MissionProgress>;
  quizStats?: Record<string, QuizTagStat>;
  lastSeen?: number;
}

export interface CityPresence {
  uid: string;
  x: number;
  y?: number;
  z: number;
  rotY: number;
  anim: 'idle' | 'walk' | 'run' | 'jump';
  name: string;
  skin: AvatarSkin;
  emote?: EmoteType | null;
  emoteAt?: number;
  zone?: 'city' | 'lobby';
  updatedAt: number;
}

export interface SessionState {
  status: SessionStatus;
  round: number;
  startedAt: number;
  countdownEnd?: number;
  roundEndAt?: number;
  hostUid: string;
  hostHeartbeat?: number;
  paused?: boolean;
  message?: string;
  sessionId?: string;
}

export interface LobbyEntry {
  uid: string;
  name: string;
  fullName?: string;
  photo: string;
  email?: string;
  ready: boolean;
  joinedAt: number;
  isBot?: boolean;
  skin?: AvatarSkin;
}

export type SnakePlayState = 'playing' | 'safe' | 'quiz' | 'out';

export interface SnakeRecord {
  uid: string;
  name: string;
  segs: string; // compressed "x,z;x,z;..."
  dir: Direction;
  alive: boolean;
  state: SnakePlayState;
  score: number;
  color: string;
  eaten: number;
  isBot?: boolean;
  spawnProtectUntil?: number;
  quizAppleId?: string | null;
  quizAppleLabel?: string | null;
  quizAppleTag?: QuestionTag | null;
  quizUntil?: number;
  quizOk?: number;
  quizBad?: number;
  roundOut?: number;
  rank?: number;
  lastMissedLabel?: string;
  lastMissedTag?: QuestionTag;
  outAt?: number;
}

export interface AppleRecord {
  id: string;
  x: number;
  z: number;
  label: string;
  tag: QuestionTag;
  claimedBy: string | null;
  respawnAt?: number | null;
}

export interface SnakeInput {
  dir: Direction;
  t: number;
}

export interface QuizSubmission {
  uid: string;
  appleId: string;
  correct: boolean;
  tag: QuestionTag;
  t: number;
}

export interface ArenaMeta {
  arena: number;
  round: number;
  playersAlive: number;
  playersSafe: number;
  playersTotal: number;
  applesLeft: number;
  applesTotal: number;
  timeLeft: number;
  tick: number;
  paused?: boolean;
  retryCount?: number;
  countdown?: number;
  winnerUid?: string | null;
  winnerName?: string | null;
}

export interface SessionResultRecord {
  uid: string;
  name: string;
  email: string;
  isBot?: boolean;
  rank: number;
  roundOut: number;
  apples: number;
  quizOk: number;
  quizBad: number;
  xp: number;
  score: number;
  missionsDone: number;
  lastMissedLabel?: string;
  lastMissedTag?: QuestionTag;
}

export interface GameSettings {
  minMisi: number;
  speed: number; // 4-12 cells/sec
  roundSeconds: number; // 20-90
  arenaMode: 'auto' | '24' | '32' | '40';
  quizOn: boolean;
  quizSeconds: number; // default 6
  difficulty: 'mudah' | 'campuran' | 'sulit';
  fullName: boolean;
}

export interface LearningObjective {
  id: string;
  code: string;
  text: string;
}

export interface QuestionItem {
  id: string;
  tingkat: QuestionDifficulty;
  tag: QuestionTag;
  pertanyaan: string;
  opsi: [string, string, string, string];
  kunci: string; // exact text of correct answer
  penjelasan: string;
  ref: string;
}

export interface AppConfig {
  passwordHashes: {
    webGuru: string;
    ruangGuru: string;
  };
  teachers: Record<string, boolean>;
  settings: GameSettings;
  materi?: {
    objectives?: LearningObjective[];
  };
  soal?: QuestionItem[];
}

export interface ClientPreferences {
  quality: GraphicsQuality;
  muted: boolean;
  musicOn: boolean;
  largeText: boolean;
  highContrast: boolean;
}

export interface BuildingInfo {
  id: string;
  missionId?: string;
  name: string;
  shortName: string;
  subtitle: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  doorX: number;
  doorZ: number;
  doorFacing: 'N' | 'S' | 'E' | 'W';
  color: string;
  roofColor: string;
  accentColor: string;
  npcName: string;
  npcRole: string;
  npcDialog: string[];
  isArena?: boolean;
}
