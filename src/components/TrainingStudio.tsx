import React, { useMemo, useRef, useState } from "react";
import { Download, Plus, Trash2, Upload } from "lucide-react";
import { getMadar } from "@/src/lib/madar-globals";
import type { GameExample, QAExample } from "@/src/types/madar";

interface TrainingStudioProps {
  customQA: QAExample[];
  customGames: GameExample[];
  onSaveQA: (next: QAExample[]) => void;
  onSaveGames: (next: GameExample[]) => void;
  onNotify: (msg: string) => void;
  brainStats: { facts: number; sourceReplies: number; arBase: number; intents: number };
}

export const TrainingStudio: React.FC<TrainingStudioProps> = ({
  customQA,
  customGames,
  onSaveQA,
  onSaveGames,
  onNotify,
  brainStats,
}) => {
  const [tab, setTab] = useState<"qa" | "games">("qa");
  const [qText, setQText] = useState("");
  const [aText, setAText] = useState("");
  const [gamePrompt, setGamePrompt] = useState("");
  const [dimension, setDimension] = useState<"2d" | "3d">("3d");
  const [genre, setGenre] = useState<GameExample["spec"]["genre"]>("platformer");
  const [scene, setScene] = useState<GameExample["spec"]["scene"]>("space");
  const [style, setStyle] = useState<GameExample["spec"]["style"]>("cinema");
  const [testInput, setTestInput] = useState("");
  const [accuracy, setAccuracy] = useState<{ total: number; correct: Record<string, number> } | null>(null);
  const [prediction, setPrediction] = useState<string>("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const builtInGames = useMemo(() => getMadar().MadarTraining?.seeds() || [], []);
  const builtInQA = useMemo(() => getMadar().MadarTraining?.qaSeeds() || [], []);

  const handleAddQA = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qText.trim() || !aText.trim()) return;
    const item: QAExample = {
      id: "qa-user-" + Date.now(),
      question: qText.trim(),
      answer: aText.trim(),
    };
    onSaveQA([item, ...customQA]);
    setQText("");
    setAText("");
    onNotify("تمت إضافة المثال وتحديث فهرس المحادثة المحلي.");
  };

  const handleAddGame = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gamePrompt.trim()) return;
    const validGenre = dimension === "3d" && ["memory", "breakout"].includes(genre) ? "platformer" : genre;
    const item: GameExample = {
      id: "game-user-" + Date.now(),
      prompt: gamePrompt.trim(),
      spec: { dimension, genre: validGenre, scene, style },
    };
    onSaveGames([item, ...customGames]);
    setGamePrompt("");
    setAccuracy(null);
    onNotify("تمت إضافة مثال اللعبة إلى مختبر التدريب.");
  };

  const handleTrainEvaluate = () => {
    const madar = getMadar();
    if (!madar.MadarTraining) return;
    try {
      const model = madar.MadarTraining.train([...builtInGames, ...customGames]);
      const ev = model.evaluate();
      setAccuracy(ev);
      if (testInput.trim()) {
        const pred = model.predict(testInput.trim());
        setPrediction(
          `التصنيف المقترح: ${pred.spec.dimension?.toUpperCase() || "-"} · ${pred.spec.genre || "-"} · ${pred.spec.scene || "-"} · ${pred.spec.style || "-"} (تشابه ${(pred.score * 100).toFixed(0)}%)`
        );
      }
      onNotify(`اكتمل التدريب والتقييم على ${ev.total} مثالًا.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "تعذر التقييم.");
    }
  };

  const handleExport = () => {
    const payload = { version: 1, qa: customQA, games: customGames };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "madar-training-data.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify("تم تصدير أمثلتك التدريبية بصيغة JSON.");
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (Array.isArray(parsed.qa)) onSaveQA([...parsed.qa, ...customQA]);
      if (Array.isArray(parsed.games)) onSaveGames([...parsed.games, ...customGames]);
      onNotify("تم استيراد الأمثلة بنجاح.");
    } catch {
      onNotify("الملف غير صالح للاستيراد.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 border-b border-[var(--border-hairline)] pb-4 text-xs sm:grid-cols-4">
        <div>
          <div className="text-[var(--ink-muted)]">الردود الأساسية</div>
          <div className="mt-0.5 text-base font-semibold tabular-nums text-[var(--ink-primary)]">
            {brainStats.arBase.toLocaleString("en-US")}
          </div>
        </div>
        <div>
          <div className="text-[var(--ink-muted)]">مكتبة اللغات</div>
          <div className="mt-0.5 text-base font-semibold tabular-nums text-[var(--ink-primary)]">
            {brainStats.sourceReplies.toLocaleString("en-US")}
          </div>
        </div>
        <div>
          <div className="text-[var(--ink-muted)]">الحقائق الموثقة</div>
          <div className="mt-0.5 text-base font-semibold tabular-nums text-[var(--ink-primary)]">
            {brainStats.facts.toLocaleString("en-US")}
          </div>
        </div>
        <div>
          <div className="text-[var(--ink-muted)]">مساحة التركيب</div>
          <div className="mt-0.5 text-base font-semibold tabular-nums text-[var(--accent)]">
            +300M
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-surface-muted)] p-1">
        <button
          onClick={() => setTab("qa")}
          className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
            tab === "qa"
              ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          تدريب المحادثة ({builtInQA.length + customQA.length})
        </button>
        <button
          onClick={() => setTab("games")}
          className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
            tab === "games"
              ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          تدريب الألعاب ({builtInGames.length + customGames.length})
        </button>
      </div>

      {tab === "qa" ? (
        <div className="flex flex-col gap-4">
          <form onSubmit={handleAddQA} className="flex flex-col gap-2.5">
            <input
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="اكتب سؤالًا أو كلمة يقولها المستخدم..."
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            />
            <textarea
              rows={2}
              value={aText}
              onChange={(e) => setAText(e.target.value)}
              placeholder="اكتب الرد الذي تريد من مدار استخدامه..."
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              إضافة وتدريب فوري
            </button>
          </form>

          <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
            {customQA.length === 0 ? (
              <p className="py-4 text-xs text-[var(--ink-muted)]">
                لم تضف أمثلة مخصصة بعد. مدار مدرب مسبقًا على {builtInQA.length} صيغة سؤال وجواب باللهجات العربية.
              </p>
            ) : (
              customQA.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="text-xs">
                    <div className="font-medium text-[var(--ink-primary)]">{item.question}</div>
                    <div className="mt-1 text-[var(--ink-secondary)]">{item.answer}</div>
                  </div>
                  <button
                    onClick={() => onSaveQA(customQA.filter((x) => x.id !== item.id))}
                    className="rounded p-1 text-[var(--ink-muted)] hover:text-[var(--danger)]"
                    aria-label="حذف المثال"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <form onSubmit={handleAddGame} className="flex flex-col gap-2.5">
            <input
              value={gamePrompt}
              onChange={(e) => setGamePrompt(e.target.value)}
              placeholder="مثال: لعبة سباق سيارات في صحراء ليلية"
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={dimension}
                onChange={(e) => setDimension(e.target.value as "2d" | "3d")}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs text-[var(--ink-primary)]"
              >
                <option value="2d">2D</option>
                <option value="3d">3D</option>
              </select>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value as GameExample["spec"]["genre"])}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs text-[var(--ink-primary)]"
              >
                <option value="platformer">منصات</option>
                <option value="runner">جري</option>
                <option value="race">سباق</option>
                <option value="collect">جمع</option>
                <option value="maze">متاهة</option>
                <option value="explore">استكشاف</option>
                {dimension === "2d" && <option value="breakout">كسر طوب</option>}
                {dimension === "2d" && <option value="memory">ذاكرة</option>}
              </select>
              <select
                value={scene}
                onChange={(e) => setScene(e.target.value as GameExample["spec"]["scene"])}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs text-[var(--ink-primary)]"
              >
                <option value="space">فضاء</option>
                <option value="desert">صحراء</option>
                <option value="city">مدينة</option>
                <option value="forest">غابة</option>
                <option value="ocean">بحر</option>
                <option value="mountains">جبال</option>
                <option value="ice">جليد</option>
                <option value="volcano">بركان</option>
              </select>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value as GameExample["spec"]["style"])}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs text-[var(--ink-primary)]"
              >
                <option value="cinema">سينمائي</option>
                <option value="neon">نيون</option>
                <option value="night">ليلي</option>
                <option value="day">نهاري</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              حفظ مثال اللعبة
            </button>
          </form>

          <div className="flex flex-col gap-2 border-t border-[var(--border-hairline)] pt-4">
            <input
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              placeholder="اختبر المصنّف: اكتب وصف لعبة..."
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            />
            <button
              onClick={handleTrainEvaluate}
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              درّب على الأمثلة وقيّم الدقة
            </button>
          </div>

          {accuracy && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 text-xs">
              <div className="font-medium text-[var(--ink-primary)] tabular-nums">
                تقييم التحقق المتقاطع ({accuracy.total} مثالًا)
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 tabular-nums text-[var(--ink-secondary)]">
                <span>الأبعاد: {Math.round((accuracy.correct.dimension / accuracy.total) * 100)}%</span>
                <span>النوع: {Math.round((accuracy.correct.genre / accuracy.total) * 100)}%</span>
                <span>العالم: {Math.round((accuracy.correct.scene / accuracy.total) * 100)}%</span>
                <span>الأسلوب: {Math.round((accuracy.correct.style / accuracy.total) * 100)}%</span>
              </div>
              {prediction && <p className="mt-2 text-[var(--accent)]">{prediction}</p>}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-[var(--border-hairline)] pt-4">
        <button
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          تصدير JSON
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
        >
          <Upload className="h-3.5 w-3.5" />
          استيراد JSON
        </button>
        <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleImport} className="hidden" />
      </div>
    </div>
  );
};
