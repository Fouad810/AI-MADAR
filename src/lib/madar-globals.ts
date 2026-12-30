import type { CinemaSpec, DialectId, GameExample, GameSpec, LevelInspection, MathResult, QAExample } from "@/src/types/madar";

export interface RuntimeController {
  reset: () => void;
  pause: (value?: boolean) => boolean;
  isPaused: () => boolean;
  control: (key: string, on: boolean) => void;
  destroy: () => void;
}

export interface FactMatch {
  fact: { kind: string; source: string; entity?: Record<string, string>; value?: unknown };
  text: string;
  source: string;
  lang?: string;
}

export interface MadarWindow {
  MadarDialect?: {
    names: Record<string, string>;
    infer: (text: string) => DialectId;
    get: (text: string, choice?: DialectId) => DialectId;
    render: (text: string, choice?: DialectId, input?: string) => string;
  };
  MadarBanter?: {
    lines: string[];
    asked: (text: string) => boolean;
    reply: (text: string, index?: number) => string;
    gentle: (text: string) => boolean;
    casual: (text: string) => boolean;
    aside: (text: string) => string;
    decorate: (text: string, input: string, enabled?: boolean) => string;
  };
  MadarMath?: {
    solve: (raw: string) => MathResult;
    recognized: (raw: string) => boolean;
  };
  MadarFacts?: {
    create: (facts: unknown[]) => {
      find: (query: string, language: string) => FactMatch | null;
    };
  };
  MadarLevelDesign?: {
    inspect: (cfg: GameSpec) => LevelInspection;
  };
  MadarForge?: {
    genres: string[];
    scenes: string[];
    palettes: Record<string, string>;
    normalize: (x?: Partial<GameSpec>) => GameSpec;
    plan: (text: string, previous?: GameSpec | null) => { action: string; config: GameSpec; changes?: string[]; specified?: string[] } | null;
    runtime: (canvas: HTMLCanvasElement, cfg: GameSpec, notify?: (s: Record<string, unknown>) => void) => RuntimeController;
    exportHTML: (spec: GameSpec) => string;
    design: (spec: GameSpec) => LevelInspection;
    balanced: (spec: GameSpec) => GameSpec;
  };
  Madar3D?: {
    runtime: (canvas: HTMLCanvasElement, cfg: GameSpec, notify?: (s: Record<string, unknown>) => void) => RuntimeController;
    exportHTML: (spec: GameSpec) => string;
  };
  MadarCinema?: {
    actions: string[];
    settings: string[];
    labels: Record<string, string>;
    settingLabels: Record<string, string>;
    cameras: Record<string, string>;
    plan: (text: string, options?: Partial<CinemaSpec>) => CinemaSpec;
    normalize: (spec?: Partial<CinemaSpec>) => CinemaSpec;
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number, spec: CinemaSpec, t?: number) => void;
    makeAudio: (spec: CinemaSpec) => Promise<{ tracks: MediaStreamTrack[]; close: () => void }>;
  };
  MadarTraining?: {
    fields: string[];
    values: Record<string, string[]>;
    seeds: () => GameExample[];
    qaSeeds: () => QAExample[];
    validate: (e: GameExample) => GameExample;
    validateQA: (e: QAExample) => QAExample;
    train: (examples: GameExample[]) => {
      predict: (text: string) => { spec: Partial<GameExample["spec"]>; score: number; neighbors: Array<{ example: GameExample; score: number }> };
      evaluate: () => { total: number; correct: Record<string, number> };
      size: number;
    };
    trainQA: (examples: QAExample[]) => {
      predict: (text: string) => { best: { example: QAExample; score: number } | null; neighbors: Array<{ example: QAExample; score: number }> };
      size: number;
    };
  };
  MadarTravel?: {
    isTravel: (text: string) => boolean;
    isNews: (text: string) => boolean;
    extractRoute: (text: string) => { origin: string; destination: string } | null;
    plan: (input: Record<string, unknown>) => { ok: boolean; message?: string; status?: string };
  };
}

export function getMadar(): MadarWindow {
  return window as unknown as MadarWindow;
}
