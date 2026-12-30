export type DialectId = "auto" | "saudi" | "gulf" | "egyptian" | "levantine" | "msa";
export type ReplyDepth = "concise" | "balanced" | "detailed";
export type ThemeMode = "light" | "dark";
export type StudioTab =
  | "agents"
  | "game"
  | "mapbuilder"
  | "sprite"
  | "sfx"
  | "cinema"
  | "code"
  | "tools"
  | "math"
  | "training"
  | "travel";

export interface GameSpec {
  version: number;
  title: string;
  dimension: "2d" | "3d";
  genre: "platformer" | "runner" | "race" | "collect" | "breakout" | "maze" | "memory" | "explore";
  layout: "balanced" | "flow" | "vertical";
  scene: "desert" | "space" | "city" | "ocean" | "forest" | "mountains" | "ice" | "volcano";
  style: "cinema" | "neon" | "night" | "day";
  difficulty: "easy" | "normal" | "hard";
  levels: number;
  speed: number;
  lives: number;
  items: number;
  obstacles: boolean;
  doubleJump: boolean;
  sound: boolean;
  movingPlatforms: boolean;
  portals: boolean;
  dash: boolean;
  checkpoint: boolean;
  gravity: "low" | "normal" | "high";
  timeLimit: number;
  playerColor: string;
  accentColor: string;
  seed: number;
}

export interface CinemaSpec {
  supported: boolean;
  reason?: string;
  subject: "person" | "weather" | "world";
  setting: "studio" | "home" | "cafe" | "park" | "city" | "beach" | "space" | "desert";
  object: "juice" | "orange" | "coffee" | "water" | "drink" | "food";
  actions: string[];
  duration: number;
  style: "cinema" | "day" | "night" | "neon";
  title: string;
  sound: boolean;
  rain: boolean;
  camera: "push" | "static" | "orbit" | "handheld";
  ratio: "16:9" | "9:16";
  seed: number;
}

export interface MathResult {
  recognized: boolean;
  ok?: boolean;
  kind?: string;
  answer?: string;
  steps?: string[];
  error?: string;
  polynomial?: string;
  value?: number;
  roots?: number[];
  discriminant?: number;
  variables?: { x: number; y: number };
}

export interface CodeArtifact {
  id: string;
  title: string;
  language: "html" | "javascript";
  code: string;
  createdAt: number;
}

export interface GameExample {
  id: string;
  prompt: string;
  spec: {
    dimension: "2d" | "3d";
    genre: GameSpec["genre"];
    scene: GameSpec["scene"];
    style: GameSpec["style"];
  };
  builtin?: boolean;
}

export interface QAExample {
  id: string;
  question: string;
  answer: string;
  builtin?: boolean;
}

export interface UserMemoryItem {
  id: string;
  kind: "fact" | "rule" | "name" | "preference";
  text: string;
  createdAt: number;
}

export interface TravelDraft {
  id: string;
  origin: string;
  destination: string;
  tripType: "oneway" | "roundtrip";
  departureDate: string;
  returnDate: string;
  adults: number;
  flexible: boolean;
  notes: string;
  createdAt: number;
}

export type InlineArtifactKind = "game" | "video" | "code" | "design" | "image";

export interface InlineQAReport {
  ok: boolean;
  syntaxOk: boolean;
  smokeOk: boolean;
  hasCanvas: boolean;
  hasLoop: boolean;
  hasControls: boolean;
  hasRestart: boolean;
  hasHud: boolean;
  noBlockingDialogs: boolean;
  noExternalDeps: boolean;
  lineCount: number;
  issues: string[];
  warnings: string[];
}

export interface InlineGameBlueprint {
  title: string;
  genre: string;
  coreLoop: string;
  uniqueMechanic: string;
  controls: string;
  visualStyle: string;
  palette: { bg: string; primary: string; secondary: string; accent: string; danger: string };
  audioTheme: string;
  winCondition: string;
  loseCondition: string;
  levelPlan: string[];
}

export interface InlineVideoSceneSpec {
  id: number;
  title: string;
  subtitleAr: string;
  durationSec: number;
  camera: string;
  visualDescription: string;
  transition: string;
}

export interface InlineVideoBlueprint {
  title: string;
  mood: string;
  duration: number;
  style: string;
  aspectRatio: "16:9" | "9:16";
  palette: { bg: string; primary: string; secondary: string; accent: string; text: string };
  musicMood: string;
  scenes: InlineVideoSceneSpec[];
}

export interface InlineBuiltGame {
  title: string;
  genre: string;
  playbookLabel?: string;
  seed: number;
  blueprint: InlineGameBlueprint;
  html: string;
  lineCount: number;
  qaReport: InlineQAReport;
  repairedRounds: number;
}

export interface InlineBuiltVideo {
  title: string;
  mood: string;
  playbookLabel?: string;
  duration: number;
  aspectRatio: "16:9" | "9:16";
  seed: number;
  blueprint: InlineVideoBlueprint;
  html: string;
  lineCount: number;
  qaReport: InlineQAReport;
  repairedRounds: number;
}

export interface InlineBuiltCode {
  title: string;
  playbookLabel?: string;
  html: string;
  lineCount: number;
  qaReport: InlineQAReport;
}

export interface InlineBuiltDesign {
  title: string;
  playbookLabel?: string;
  html: string;
  lineCount: number;
  qaReport: InlineQAReport;
}

export interface InlineBuiltImage {
  title: string;
  prompt: string;
  imageUrl: string;
  mimeType: string;
  aspectRatio: "1:1" | "16:9" | "9:16" | "4:3";
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  userQuery?: string;
  source?: "brain" | "math" | "fact" | "qa" | "game" | "cinema" | "code" | "travel" | "banter";
  intent?: string;
  dialect?: DialectId;
  combinationSpace?: number;
  variationIndex?: number;
  artifactTab?: StudioTab;
  artifactLabel?: string;
  inlineArtifactKind?: InlineArtifactKind;
  inlineArtifactPrompt?: string;
  inlineArtifactRatio?: "16:9" | "9:16";
  inlineArtifactAspect?: "1:1" | "16:9" | "9:16" | "4:3";
  inlineArtifactMode?: "cinema" | "explainer";
  builtGame?: InlineBuiltGame;
  builtVideo?: InlineBuiltVideo;
  builtCode?: InlineBuiltCode;
  builtDesign?: InlineBuiltDesign;
  builtImage?: InlineBuiltImage;
  mathResult?: MathResult;
  factSource?: string;
  gameSpec?: GameSpec;
  cinemaSpec?: CinemaSpec;
  codeArtifact?: CodeArtifact;
  thinkingSteps?: string[];
  thinkingMs?: number;
  moodLabel?: string;
  followUpQuestions?: string[];
  followUpTitle?: string;
  toolsUsed?: Array<{ name: string; labelAr: string }>;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface MadarSettings {
  dialect: DialectId;
  banter: boolean;
  depth: ReplyDepth;
  theme: ThemeMode;
  thinking?: boolean;
}

export interface LevelInspection {
  genre: string;
  layout: string;
  levels: Array<{
    level: number;
    platforms: number;
    collectibles: number;
    hazards: number;
    reachableFromGround: boolean;
    groundContinuous: boolean;
  }>;
  notes: string[];
}
