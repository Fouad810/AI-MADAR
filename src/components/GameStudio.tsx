import React, { useEffect, useMemo, useRef, useState } from "react";
import { Download, Pause, Play, RefreshCw, ShieldCheck, Shuffle, SlidersHorizontal, Sparkles } from "lucide-react";
import { getMadar, type RuntimeController } from "@/src/lib/madar-globals";
import type { GameSpec, LevelInspection } from "@/src/types/madar";

const GENRE_LABELS: Record<GameSpec["genre"], string> = {
  platformer: "منصات وقفز",
  runner: "جري لا نهائي",
  race: "سباق مسارات",
  collect: "جمع عناصر",
  breakout: "كسر الطوب",
  maze: "متاهة",
  memory: "بطاقات ذاكرة",
  explore: "استكشاف حر",
};

const SCENE_LABELS: Record<GameSpec["scene"], string> = {
  desert: "صحراء",
  space: "فضاء",
  city: "مدينة",
  ocean: "بحر ومحيط",
  forest: "غابة",
  mountains: "جبال",
  ice: "جليد وثلج",
  volcano: "بركان",
};

const STYLE_LABELS: Record<GameSpec["style"], string> = {
  cinema: "سينمائي",
  neon: "نيون",
  night: "ليلي",
  day: "نهاري",
};

const DIFF_LABELS: Record<GameSpec["difficulty"], string> = {
  easy: "سهل",
  normal: "متوسط",
  hard: "صعب",
};

const LAYOUT_LABELS: Record<GameSpec["layout"], string> = {
  balanced: "متوازن",
  flow: "انسيابي",
  vertical: "رأسي",
};

export function createDefaultGameSpec(): GameSpec {
  const madar = getMadar();
  if (madar.MadarForge) {
    return madar.MadarForge.normalize({
      title: "مغامرة مدار الفضائية",
      dimension: "3d",
      genre: "platformer",
      scene: "space",
      style: "cinema",
      difficulty: "normal",
      levels: 4,
      speed: 5,
      lives: 3,
      doubleJump: true,
      obstacles: true,
      movingPlatforms: true,
      portals: false,
      dash: true,
      seed: 4219,
    });
  }
  return {
    version: 1,
    title: "مغامرة مدار الفضائية",
    dimension: "2d",
    genre: "platformer",
    layout: "balanced",
    scene: "space",
    style: "cinema",
    difficulty: "normal",
    levels: 3,
    speed: 5,
    lives: 3,
    items: 12,
    obstacles: true,
    doubleJump: true,
    sound: true,
    movingPlatforms: false,
    portals: false,
    dash: true,
    checkpoint: true,
    gravity: "normal",
    timeLimit: 0,
    playerColor: "#b45334",
    accentColor: "#f0b44c",
    seed: 42,
  };
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface GameStudioProps {
  spec: GameSpec;
  onChange: (next: GameSpec) => void;
  onNotify: (msg: string) => void;
  onOpenAgents?: () => void;
}

export const GameStudio: React.FC<GameStudioProps> = ({ spec, onChange, onNotify, onOpenAgents }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<RuntimeController | null>(null);
  const [paused, setPaused] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [inspection, setInspection] = useState<LevelInspection | null>(null);
  const [error, setError] = useState<string>("");
  const [hud, setHud] = useState<{ level: number; score: number; lives: number; mode: string }>({
    level: 1,
    score: 0,
    lives: spec.lives,
    mode: "play",
  });

  const safeSpec = useMemo(() => {
    const madar = getMadar();
    const next = { ...spec };
    if (next.dimension === "3d" && ["memory", "breakout"].includes(next.genre)) {
      next.genre = "platformer";
    }
    return madar.MadarForge ? madar.MadarForge.normalize(next) : next;
  }, [spec]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const madar = getMadar();
    setError("");
    setPaused(false);
    controllerRef.current?.destroy();
    controllerRef.current = null;

    try {
      const notify = (s: Record<string, unknown>) => {
        setHud({
          level: Number(s.level || 1),
          score: Number(s.score || 0),
          lives: Number(s.lives || safeSpec.lives),
          mode: String(s.mode || "play"),
        });
      };

      if (safeSpec.dimension === "3d" && madar.Madar3D) {
        controllerRef.current = madar.Madar3D.runtime(canvas, safeSpec, notify);
      } else if (madar.MadarForge) {
        controllerRef.current = madar.MadarForge.runtime(canvas, safeSpec, notify);
      } else {
        setError("محرك الألعاب غير محمّل بعد.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تشغيل اللعبة على هذا المتصفح.");
    }

    return () => {
      controllerRef.current?.destroy();
      controllerRef.current = null;
    };
  }, [safeSpec]);

  const handlePause = () => {
    if (!controllerRef.current) return;
    const next = controllerRef.current.pause();
    setPaused(next);
  };

  const handleReset = () => {
    controllerRef.current?.reset();
    setPaused(false);
  };

  const handleInspect = () => {
    const madar = getMadar();
    if (!madar.MadarForge) return;
    const res = madar.MadarForge.design(safeSpec);
    setInspection(res);
    onNotify("تم فحص تصميم المراحل هندسيًا.");
  };

  const handleBalance = () => {
    const madar = getMadar();
    if (!madar.MadarForge) return;
    const balanced = madar.MadarForge.balanced(safeSpec);
    onChange(balanced);
    onNotify("تمت موازنة الصعوبة وتحديث اللعبة.");
  };

  const handleRandomize = () => {
    const madar = getMadar();
    const dims: Array<"2d" | "3d"> = ["2d", "3d"];
    const dim = dims[Math.floor(Math.random() * dims.length)];
    const validGenres = (Object.keys(GENRE_LABELS) as GameSpec["genre"][]).filter(
      (g) => dim === "2d" || !["memory", "breakout"].includes(g)
    );
    const scenes = Object.keys(SCENE_LABELS) as GameSpec["scene"][];
    const styles = Object.keys(STYLE_LABELS) as GameSpec["style"][];
    const genre = validGenres[Math.floor(Math.random() * validGenres.length)];
    const scene = scenes[Math.floor(Math.random() * scenes.length)];
    const style = styles[Math.floor(Math.random() * styles.length)];
    const next: GameSpec = {
      ...safeSpec,
      title: `${GENRE_LABELS[genre]} · ${SCENE_LABELS[scene]}`,
      dimension: dim,
      genre,
      scene,
      style,
      seed: Math.floor(Math.random() * 999999) + 1,
    };
    onChange(madar.MadarForge ? madar.MadarForge.normalize(next) : next);
    setInspection(null);
    onNotify("تم توليد لعبة جديدة بالكامل.");
  };

  const handleExportHTML = () => {
    const madar = getMadar();
    const html =
      safeSpec.dimension === "3d" && madar.Madar3D
        ? madar.Madar3D.exportHTML(safeSpec)
        : madar.MadarForge?.exportHTML(safeSpec);
    if (!html) return;
    downloadFile(html, `madar-game-${safeSpec.seed}.html`, "text/html;charset=utf-8");
    onNotify("تم تنزيل ملف اللعبة المستقل بصيغة HTML.");
  };

  const handleExportJSON = () => {
    downloadFile(JSON.stringify(safeSpec, null, 2), `madar-game-${safeSpec.seed}.json`, "application/json");
    onNotify("تم تنزيل مواصفات اللعبة بصيغة JSON.");
  };

  const pressControl = (key: string, down: boolean) => {
    controllerRef.current?.control(key, down);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[var(--ink-primary)]">{safeSpec.title}</h3>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums">
            {safeSpec.dimension.toUpperCase()} · {GENRE_LABELS[safeSpec.genre]} · {SCENE_LABELS[safeSpec.scene]} · المرحلة {hud.level}/{safeSpec.levels} · النقاط {hud.score} · المحاولات {hud.lives}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenAgents && (
            <button
              onClick={onOpenAgents}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              طوّرها بـ 4,950 وكيل
            </button>
          )}
          <button
            onClick={handleRandomize}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
          >
            <Shuffle className="h-3.5 w-3.5" />
            لعبة عشوائية
          </button>
          <button
            onClick={() => setShowSettings((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showSettings
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            تخصيص
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[#191816]">
        {error ? (
          <div className="flex h-64 items-center justify-center p-6 text-center text-sm text-[#f0ebe3]">
            {error}
          </div>
        ) : (
          <canvas
            key={`${safeSpec.dimension}-${safeSpec.seed}`}
            ref={canvasRef}
            className="block aspect-video w-full cursor-pointer touch-none"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handlePause}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? "متابعة اللعب" : "إيقاف مؤقت"}
          </button>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            إعادة
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { k: "arrowright", label: "يمين" },
            { k: "arrowleft", label: "يسار" },
            { k: " ", label: "قفز" },
            { k: "x", label: "اندفاع" },
          ].map((btn) => (
            <button
              key={btn.k}
              onPointerDown={(e) => {
                e.preventDefault();
                pressControl(btn.k, true);
              }}
              onPointerUp={() => pressControl(btn.k, false)}
              onPointerCancel={() => pressControl(btn.k, false)}
              onPointerLeave={() => pressControl(btn.k, false)}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] active:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-[var(--ink-muted)]">
        التحكم: الأسهم أو WASD للحركة، المسافة للقفز، وX للاندفاع عند تفعيله.
      </p>

      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-4">
        <button
          onClick={handleInspect}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          فحص تصميم المراحل
        </button>
        <button
          onClick={handleBalance}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
        >
          <Sparkles className="h-3.5 w-3.5" />
          موازنة الصعوبة
        </button>
        <button
          onClick={handleExportHTML}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          تنزيل اللعبة HTML
        </button>
        <button
          onClick={handleExportJSON}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
        >
          مواصفات JSON
        </button>
      </div>

      {showSettings && (
        <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
            اسم اللعبة
            <input
              value={safeSpec.title}
              onChange={(e) => onChange({ ...safeSpec, title: e.target.value })}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
            الأبعاد
            <select
              value={safeSpec.dimension}
              onChange={(e) => {
                const dim = e.target.value as "2d" | "3d";
                onChange({
                  ...safeSpec,
                  dimension: dim,
                  genre: dim === "3d" && ["memory", "breakout"].includes(safeSpec.genre) ? "platformer" : safeSpec.genre,
                });
              }}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              <option value="2d">ثنائية الأبعاد (2D)</option>
              <option value="3d">ثلاثية الأبعاد (WebGL 3D)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
            نوع اللعبة
            <select
              value={safeSpec.genre}
              onChange={(e) => onChange({ ...safeSpec, genre: e.target.value as GameSpec["genre"] })}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {(Object.entries(GENRE_LABELS) as Array<[GameSpec["genre"], string]>)
                .filter(([k]) => safeSpec.dimension === "2d" || !["memory", "breakout"].includes(k))
                .map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
            العالم
            <select
              value={safeSpec.scene}
              onChange={(e) => onChange({ ...safeSpec, scene: e.target.value as GameSpec["scene"] })}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {(Object.entries(SCENE_LABELS) as Array<[GameSpec["scene"], string]>).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
            الأسلوب البصري
            <select
              value={safeSpec.style}
              onChange={(e) => onChange({ ...safeSpec, style: e.target.value as GameSpec["style"] })}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {(Object.entries(STYLE_LABELS) as Array<[GameSpec["style"], string]>).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
            الصعوبة والتوزيع
            <div className="grid grid-cols-2 gap-2">
              <select
                value={safeSpec.difficulty}
                onChange={(e) => onChange({ ...safeSpec, difficulty: e.target.value as GameSpec["difficulty"] })}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-sm text-[var(--ink-primary)]"
              >
                {(Object.entries(DIFF_LABELS) as Array<[GameSpec["difficulty"], string]>).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <select
                value={safeSpec.layout}
                onChange={(e) => onChange({ ...safeSpec, layout: e.target.value as GameSpec["layout"] })}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-sm text-[var(--ink-primary)]"
              >
                {(Object.entries(LAYOUT_LABELS) as Array<[GameSpec["layout"], string]>).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
            المراحل: <span className="tabular-nums font-medium">{safeSpec.levels}</span>
            <input
              type="range"
              min={1}
              max={12}
              value={safeSpec.levels}
              onChange={(e) => onChange({ ...safeSpec, levels: Number(e.target.value) })}
              className="accent-[var(--accent)]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
            السرعة: <span className="tabular-nums font-medium">{safeSpec.speed}</span>
            <input
              type="range"
              min={1}
              max={10}
              value={safeSpec.speed}
              onChange={(e) => onChange({ ...safeSpec, speed: Number(e.target.value) })}
              className="accent-[var(--accent)]"
            />
          </label>
          <div className="flex flex-wrap gap-4 sm:col-span-2">
            {[
              { key: "doubleJump", label: "قفز مزدوج" },
              { key: "dash", label: "اندفاع (X)" },
              { key: "portals", label: "بوابات" },
              { key: "obstacles", label: "عوائق" },
              { key: "movingPlatforms", label: "منصات متحركة" },
              { key: "sound", label: "مؤثرات صوتية" },
            ].map((opt) => (
              <label key={opt.key} className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                <input
                  type="checkbox"
                  checked={Boolean(safeSpec[opt.key as keyof GameSpec])}
                  onChange={(e) => onChange({ ...safeSpec, [opt.key]: e.target.checked })}
                  className="accent-[var(--accent)]"
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>
      )}

      {inspection && (
        <div className="border-t border-[var(--border-hairline)] pt-4">
          <h4 className="mb-2 text-sm font-semibold text-[var(--ink-primary)]">تقرير فحص المراحل</h4>
          {inspection.levels.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
                    <th className="py-2 font-medium">المرحلة</th>
                    <th className="py-2 font-medium">المنصات</th>
                    <th className="py-2 font-medium">المقتنيات</th>
                    <th className="py-2 font-medium">العوائق</th>
                    <th className="py-2 font-medium">الوصول بالقفز</th>
                  </tr>
                </thead>
                <tbody>
                  {inspection.levels.map((lv) => (
                    <tr key={lv.level} className="border-b border-[var(--border-hairline)]/60">
                      <td className="py-2">{lv.level}</td>
                      <td className="py-2">{lv.platforms}</td>
                      <td className="py-2">{lv.collectibles}</td>
                      <td className="py-2">{lv.hazards}</td>
                      <td className="py-2 text-[var(--success)]">
                        {lv.reachableFromGround ? "ممكن" : "مرتفع"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {inspection.notes.map((n, idx) => (
            <p key={idx} className="mt-2 text-xs text-[var(--ink-muted)]">
              {n}
            </p>
          ))}
        </div>
      )}
    </div>
  );
};
