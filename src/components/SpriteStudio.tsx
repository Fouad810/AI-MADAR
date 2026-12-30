import React, { useRef, useState } from "react";
import { Download, Eraser, Trash2 } from "lucide-react";

const SIZE = 16;
const COLORS = [
  "#1e1c19",
  "#b45334",
  "#e07a5f",
  "#f4b942",
  "#2c8a56",
  "#3b82c4",
  "#7b5ea7",
  "#d95d88",
  "#f0ebe3",
  "#ffffff",
];

function createEmptyGrid(): string[][] {
  return Array.from({ length: SIZE }, () => Array<string>(SIZE).fill(""));
}

interface SpriteStudioProps {
  onNotify: (msg: string) => void;
}

export const SpriteStudio: React.FC<SpriteStudioProps> = ({ onNotify }) => {
  const [grid, setGrid] = useState<string[][]>(() => createEmptyGrid());
  const [color, setColor] = useState("#b45334");
  const [mirror, setMirror] = useState(true);
  const [erasing, setErasing] = useState(false);
  const drawingRef = useRef(false);

  const paint = (r: number, c: number) => {
    setGrid((prev) => {
      const next = prev.map((row) => [...row]);
      const val = erasing ? "" : color;
      next[r][c] = val;
      if (mirror) next[r][SIZE - 1 - c] = val;
      return next;
    });
  };

  const handleExportPNG = () => {
    const canvas = document.createElement("canvas");
    const scale = 16;
    canvas.width = SIZE * scale;
    canvas.height = SIZE * scale;
    const ctx = canvas.getContext("2d")!;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c]) {
          ctx.fillStyle = grid[r][c];
          ctx.fillRect(c * scale, r * scale, scale, scale);
        }
      }
    }
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `madar-sprite-${Date.now()}.png`;
    a.click();
    onNotify("تم تنزيل الشخصية بصيغة PNG شفافة.");
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify({ size: SIZE, pixels: grid }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `madar-sprite-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify("تم تنزيل مصفوفة البكسل JSON.");
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-base font-semibold text-[var(--ink-primary)]">رسّام الشخصيات والبكسل (16×16)</h3>
        <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
          صمّم شخصية أو عنصرًا لألعابك من الصفر مع التناظر الأفقي وتصدير PNG شفاف.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {COLORS.map((hex) => (
            <button
              key={hex}
              onClick={() => {
                setColor(hex);
                setErasing(false);
              }}
              className={`h-7 w-7 rounded-md border-2 transition-transform ${
                !erasing && color === hex ? "scale-110 border-[var(--accent)]" : "border-[var(--border-hairline)]"
              }`}
              style={{ backgroundColor: hex }}
              aria-label={`لون ${hex}`}
            />
          ))}
        </div>
        <button
          onClick={() => setErasing((e) => !e)}
          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs ${
            erasing
              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
              : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
          }`}
        >
          <Eraser className="h-3.5 w-3.5" />
          ممحاة
        </button>
        <label className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
          <input
            type="checkbox"
            checked={mirror}
            onChange={(e) => setMirror(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          تناظر أفقي
        </label>
      </div>

      <div
        className="mx-auto aspect-square w-full max-w-[380px] overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] select-none"
        style={{
          backgroundImage:
            "linear-gradient(45deg, #efe9df 25%, transparent 25%), linear-gradient(-45deg, #efe9df 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #efe9df 75%), linear-gradient(-45deg, transparent 75%, #efe9df 75%)",
          backgroundSize: "16px 16px",
          backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
        }}
        onPointerUp={() => (drawingRef.current = false)}
        onPointerLeave={() => (drawingRef.current = false)}
      >
        <div
          className="grid h-full w-full"
          style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${SIZE}, minmax(0, 1fr))` }}
        >
          {grid.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                type="button"
                onPointerDown={() => {
                  drawingRef.current = true;
                  paint(r, c);
                }}
                onPointerEnter={() => {
                  if (drawingRef.current) paint(r, c);
                }}
                className="border-[0.5px] border-[#d8cfc2]/40 p-0"
                style={{ backgroundColor: cell || "transparent" }}
                aria-label={`بكسل ${r},${c}`}
              />
            ))
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={handleExportPNG}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          تنزيل PNG شفاف
        </button>
        <button
          onClick={handleExportJSON}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
        >
          مصفوفة JSON
        </button>
        <button
          onClick={() => setGrid(createEmptyGrid())}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs text-[var(--ink-muted)] hover:text-[var(--danger)] whitespace-nowrap shrink-0"
        >
          <Trash2 className="h-3.5 w-3.5" />
          مسح اللوحة
        </button>
      </div>
    </div>
  );
};
