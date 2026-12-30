import React, { useEffect, useRef, useState } from "react";
import { Download, Film, Image as ImageIcon, Pause, Play } from "lucide-react";
import { getMadar } from "@/src/lib/madar-globals";
import type { CinemaSpec } from "@/src/types/madar";

const ACTION_OPTIONS = [
  { id: "walk", label: "مشي" },
  { id: "wave", label: "تلويح" },
  { id: "drink", label: "شرب" },
  { id: "pour", label: "سكب" },
  { id: "run", label: "جري" },
  { id: "jump", label: "قفز" },
  { id: "sit", label: "جلوس" },
  { id: "read", label: "قراءة" },
  { id: "write", label: "كتابة" },
  { id: "eat", label: "أكل" },
  { id: "dance", label: "رقص" },
  { id: "drive", label: "قيادة" },
  { id: "rain", label: "مطر" },
  { id: "ambient", label: "مشهد عام" },
];

const SETTING_OPTIONS = [
  { id: "park", label: "حديقة" },
  { id: "cafe", label: "مقهى" },
  { id: "city", label: "مدينة" },
  { id: "beach", label: "شاطئ" },
  { id: "space", label: "فضاء" },
  { id: "desert", label: "صحراء" },
  { id: "home", label: "منزل" },
  { id: "studio", label: "استوديو" },
];

const POSTER_THEMES = [
  { id: "warm", label: "ورقي دافئ", bg1: "#fbf9f5", bg2: "#e8dfd2", ink: "#1e1c19", accent: "#b45334" },
  { id: "charcoal", label: "فحمي أنيق", bg1: "#1e1c19", bg2: "#352e27", ink: "#f0ebe3", accent: "#d47454" },
  { id: "emerald", label: "أخضر هادئ", bg1: "#1b342b", bg2: "#2c5a4a", ink: "#f2f5f3", accent: "#d6b26f" },
  { id: "slate", label: "أزرق ليلي", bg1: "#1d2738", bg2: "#30435f", ink: "#eef2f8", accent: "#e89d58" },
];

export function createDefaultCinemaSpec(): CinemaSpec {
  return {
    supported: true,
    subject: "person",
    setting: "park",
    object: "coffee",
    actions: ["walk", "wave"],
    duration: 6,
    style: "cinema",
    title: "لحظة هادئة في الحديقة",
    sound: true,
    rain: false,
    camera: "push",
    ratio: "16:9",
    seed: 108,
  };
}

interface CinemaStudioProps {
  spec: CinemaSpec;
  onChange: (next: CinemaSpec) => void;
  onNotify: (msg: string) => void;
}

export const CinemaStudio: React.FC<CinemaStudioProps> = ({ spec, onChange, onNotify }) => {
  const [subTab, setSubTab] = useState<"video" | "poster">("video");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const posterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [exporting, setExporting] = useState(false);

  // Poster states
  const [posterTitle, setPosterTitle] = useState("مدار ستوديو");
  const [posterSubtitle, setPosterSubtitle] = useState("مساحة الإبداع والذكاء العربي الهادئ");
  const [posterFooter, setPosterFooter] = useState("تصميم فوري محلي · 2026");
  const [posterTheme, setPosterTheme] = useState(POSTER_THEMES[0].id);

  // Video render loop
  useEffect(() => {
    if (subTab !== "video") return;
    const canvas = canvasRef.current;
    const madar = getMadar();
    if (!canvas || !madar.MadarCinema) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = spec.ratio === "9:16" ? 540 : 960;
    const H = spec.ratio === "9:16" ? 960 : 540;
    canvas.width = W;
    canvas.height = H;

    let raf = 0;
    let last = performance.now();
    let t = currentTime;

    const drawFrame = (now: number) => {
      if (playing) {
        const dt = Math.min(0.05, (now - last) / 1000);
        t = (t + dt) % spec.duration;
        setCurrentTime(t);
      }
      last = now;
      try {
        madar.MadarCinema!.draw(ctx, W, H, spec, t);
      } catch {
        // wait for valid spec
      }
      raf = requestAnimationFrame(drawFrame);
    };
    raf = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(raf);
  }, [spec, playing, subTab]);

  // Poster draw effect
  useEffect(() => {
    if (subTab !== "poster") return;
    const canvas = posterCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const theme = POSTER_THEMES.find((p) => p.id === posterTheme) || POSTER_THEMES[0];
    const W = 900;
    const H = 1200;
    canvas.width = W;
    canvas.height = H;

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, theme.bg1);
    grad.addColorStop(1, theme.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric orbital motif
    ctx.save();
    ctx.strokeStyle = theme.accent + "44";
    ctx.lineWidth = 2;
    for (let r = 140; r <= 380; r += 60) {
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.42, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.arc(W / 2 + 200, H * 0.42 - 140, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.42, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Inner hairline border
    ctx.strokeStyle = theme.ink + "24";
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    // Typography (RTL Arabic)
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.fillStyle = theme.ink;
    ctx.font = '700 72px "Amiri", "IBM Plex Sans Arabic", Georgia, serif';
    ctx.fillText(posterTitle || "عنوان التصميم", W / 2, H * 0.72, W - 160);

    ctx.fillStyle = theme.ink + "c8";
    ctx.font = '400 30px "IBM Plex Sans Arabic", Tahoma, sans-serif';
    ctx.fillText(posterSubtitle, W / 2, H * 0.79, W - 180);

    ctx.fillStyle = theme.accent;
    ctx.fillRect(W / 2 - 48, H * 0.84, 96, 3);

    ctx.fillStyle = theme.ink + "99";
    ctx.font = '400 22px "IBM Plex Sans Arabic", Tahoma, sans-serif';
    ctx.fillText(posterFooter, W / 2, H * 0.90, W - 180);
  }, [subTab, posterTitle, posterSubtitle, posterFooter, posterTheme]);

  const handleToggleAction = (id: string) => {
    const exists = spec.actions.includes(id);
    if (exists && spec.actions.length === 1) return;
    let nextActions: string[];
    if (id === "drive") {
      nextActions = ["drive"];
    } else if (exists) {
      nextActions = spec.actions.filter((a) => a !== id);
    } else {
      nextActions = [...spec.actions.filter((a) => a !== "drive"), id].slice(-4);
    }
    onChange({ ...spec, actions: nextActions });
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    const madar = getMadar();
    if (!canvas || !madar.MadarCinema || typeof MediaRecorder === "undefined") {
      onNotify("متصفحك لا يدعم تصدير الفيديو المباشر عبر MediaRecorder.");
      return;
    }
    setExporting(true);
    setPlaying(false);
    try {
      const stream = canvas.captureStream(30);
      const audio = await madar.MadarCinema.makeAudio(spec).catch(() => ({ tracks: [], close: () => {} }));
      audio.tracks.forEach((tr) => stream.addTrack(tr));

      const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : MediaRecorder.isTypeSupported("video/webm")
          ? "video/webm"
          : "";
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mime || "video/webm" }));
      });
      const ctx = canvas.getContext("2d")!;
      recorder.start();
      const start = performance.now();
      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          const elapsed = (now - start) / 1000;
          if (elapsed >= spec.duration) {
            resolve();
            return;
          }
          madar.MadarCinema!.draw(ctx, canvas.width, canvas.height, spec, elapsed);
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
      recorder.stop();
      const blob = await done;
      audio.close();
      stream.getTracks().forEach((tr) => tr.stop());
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `madar-video-${spec.seed}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotify("تم تصدير الفيديو المحلي بصيغة WebM.");
    } catch {
      onNotify("تعذر إكمال تصدير الفيديو في هذا المتصفح.");
    } finally {
      setExporting(false);
      setPlaying(true);
    }
  };

  const handleDownloadPoster = () => {
    const canvas = posterCanvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `madar-poster-${Date.now()}.png`;
    a.click();
    onNotify("تم تنزيل البوستر بجودة PNG.");
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-surface-muted)] p-1">
        <button
          onClick={() => setSubTab("video")}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            subTab === "video"
              ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <Film className="h-3.5 w-3.5" />
          مشاهد الفيديو
        </button>
        <button
          onClick={() => setSubTab("poster")}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            subTab === "poster"
              ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          مصمم البوسترات PNG
        </button>
      </div>

      {subTab === "video" ? (
        <>
          <div className="flex justify-center overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[#191816]">
            <canvas
              ref={canvasRef}
              className={spec.ratio === "9:16" ? "max-h-[420px] w-auto" : "aspect-video w-full"}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPlaying((p) => !p)}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? "إيقاف" : "تشغيل"}
              </button>
              <span className="text-xs text-[var(--ink-muted)] tabular-nums">
                {currentTime.toFixed(1)} / {spec.duration}.0 ث
              </span>
            </div>
            <button
              onClick={handleExportVideo}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? "جاري التصدير..." : "تصدير فيديو WebM"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)] sm:col-span-2">
              عنوان المشهد
              <input
                value={spec.title}
                onChange={(e) => onChange({ ...spec, title: e.target.value })}
                placeholder="اكتب عنوانًا يظهر على الفيديو..."
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
              البيئة
              <select
                value={spec.setting}
                onChange={(e) => onChange({ ...spec, setting: e.target.value as CinemaSpec["setting"] })}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {SETTING_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
              الإضاءة والأسلوب
              <select
                value={spec.style}
                onChange={(e) => onChange({ ...spec, style: e.target.value as CinemaSpec["style"] })}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                <option value="cinema">سينمائي</option>
                <option value="day">نهاري</option>
                <option value="night">ليلي</option>
                <option value="neon">نيون</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
              حركة الكاميرا
              <select
                value={spec.camera}
                onChange={(e) => onChange({ ...spec, camera: e.target.value as CinemaSpec["camera"] })}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                <option value="push">دفع بطيء</option>
                <option value="static">ثابتة</option>
                <option value="orbit">حركة جانبية</option>
                <option value="handheld">اهتزاز خفيف</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
              النسبة والمدة
              <div className="flex items-center gap-2">
                <select
                  value={spec.ratio}
                  onChange={(e) => onChange({ ...spec, ratio: e.target.value as "16:9" | "9:16" })}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-sm text-[var(--ink-primary)]"
                >
                  <option value="16:9">أفقي 16:9</option>
                  <option value="9:16">عمودي 9:16</option>
                </select>
                <input
                  type="number"
                  min={3}
                  max={15}
                  value={spec.duration}
                  onChange={(e) =>
                    onChange({ ...spec, duration: Math.max(3, Math.min(15, Number(e.target.value) || 5)) })
                  }
                  className="w-20 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-sm tabular-nums text-[var(--ink-primary)]"
                />
              </div>
            </label>
            <div className="sm:col-span-2">
              <div className="mb-1.5 text-xs text-[var(--ink-secondary)]">الحركات المتتابعة (حتى 4 حركات)</div>
              <div className="flex flex-wrap gap-1.5">
                {ACTION_OPTIONS.map((act) => {
                  const active = spec.actions.includes(act.id);
                  return (
                    <button
                      key={act.id}
                      onClick={() => handleToggleAction(act.id)}
                      className={`rounded-md border px-2.5 py-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
                      }`}
                    >
                      {act.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={spec.rain}
                onChange={(e) => onChange({ ...spec, rain: e.target.checked })}
                className="accent-[var(--accent)]"
              />
              إضافة أجواء مطر
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={spec.sound}
                onChange={(e) => onChange({ ...spec, sound: e.target.checked })}
                className="accent-[var(--accent)]"
              />
              مؤثرات صوتية عند التصدير
            </label>
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex justify-center overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] p-4">
            <canvas ref={posterCanvasRef} className="max-h-[380px] w-auto rounded-lg shadow-sm" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)] sm:col-span-2">
              العنوان الرئيسي
              <input
                value={posterTitle}
                onChange={(e) => setPosterTitle(e.target.value)}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)] sm:col-span-2">
              الوصف المختصر
              <input
                value={posterSubtitle}
                onChange={(e) => setPosterSubtitle(e.target.value)}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
              التذييل
              <input
                value={posterFooter}
                onChange={(e) => setPosterFooter(e.target.value)}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
              الطابع اللوني
              <select
                value={posterTheme}
                onChange={(e) => setPosterTheme(e.target.value)}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              >
                {POSTER_THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button
            onClick={handleDownloadPoster}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            <Download className="h-3.5 w-3.5" />
            تنزيل البوستر PNG
          </button>
        </div>
      )}
    </div>
  );
};
