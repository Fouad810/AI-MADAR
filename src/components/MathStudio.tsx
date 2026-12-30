import React, { useState } from "react";
import { BookOpen, Calculator, Search } from "lucide-react";
import { getMadar } from "@/src/lib/madar-globals";
import type { MathResult } from "@/src/types/madar";

const MATH_EXAMPLES = [
  "س^2 - 5س + 6 = 0",
  "3س + 7 = 22",
  "2س + ص = 10; س - ص = 2",
  "(14 + 6) * 3^2 - 8 / 2",
];

const FACT_EXAMPLES = [
  "ما عاصمة اليابان؟",
  "العدد الذري للذهب",
  "عملة السعودية",
  "ما قارة مصر؟",
];

interface MathStudioProps {
  initialResult?: MathResult | null;
  onSolveAsk: (q: string) => { text: string; source: string } | null;
}

export const MathStudio: React.FC<MathStudioProps> = ({ initialResult, onSolveAsk }) => {
  const [mode, setMode] = useState<"math" | "facts">("math");
  const [expr, setExpr] = useState("س^2 - 5س + 6 = 0");
  const [result, setResult] = useState<MathResult | null>(initialResult || null);
  const [history, setHistory] = useState<Array<{ expr: string; answer: string }>>([]);

  const [factQuery, setFactQuery] = useState("");
  const [factResult, setFactResult] = useState<{ text: string; source: string } | null>(null);
  const [factSearched, setFactSearched] = useState(false);

  const handleSolve = (targetExpr?: string) => {
    const q = (targetExpr ?? expr).trim();
    if (!q) return;
    const madar = getMadar();
    if (!madar.MadarMath) return;
    const res = madar.MadarMath.solve(q);
    setResult(res);
    if (res.ok && res.answer) {
      setHistory((prev) => [{ expr: q, answer: res.answer! }, ...prev.filter((h) => h.expr !== q)].slice(0, 6));
    }
  };

  const handleFactSearch = (target?: string) => {
    const q = (target ?? factQuery).trim();
    if (!q) return;
    setFactQuery(q);
    setFactSearched(true);
    setFactResult(onSolveAsk(q));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-surface-muted)] p-1">
        <button
          onClick={() => setMode("math")}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
            mode === "math"
              ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <Calculator className="h-3.5 w-3.5" />
          مختبر الرياضيات
        </button>
        <button
          onClick={() => setMode("facts")}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
            mode === "facts"
              ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          مكتبة الحقائق (1,233)
        </button>
      </div>

      {mode === "math" ? (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSolve();
            }}
            className="flex flex-col gap-2"
          >
            <label className="text-xs text-[var(--ink-secondary)]">
              أدخل عملية حسابية أو معادلة خطية أو تربيعية أو نظامًا من معادلتين
            </label>
            <div className="flex gap-2">
              <input
                dir="ltr"
                value={expr}
                onChange={(e) => setExpr(e.target.value)}
                placeholder="س^2 - 5س + 6 = 0"
                className="flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm text-[var(--ink-primary)]"
              />
              <button
                type="submit"
                className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
              >
                احسب
              </button>
            </div>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {MATH_EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => {
                  setExpr(ex);
                  handleSolve(ex);
                }}
                dir="ltr"
                className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] whitespace-nowrap shrink-0"
              >
                {ex}
              </button>
            ))}
          </div>

          {result && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              {result.ok ? (
                <>
                  <div className="text-xs text-[var(--ink-muted)]">الإجابة النهائية</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-[var(--accent)] tabular-nums">
                    {result.answer}
                  </div>
                  {result.steps && result.steps.length > 0 && (
                    <ol className="mt-4 space-y-1.5 border-t border-[var(--border-hairline)] pt-3 text-sm text-[var(--ink-secondary)]">
                      {result.steps.map((s, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">{idx + 1}.</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </>
              ) : (
                <p className="text-sm text-[var(--danger)]">{result.error || "تعذر حل المسألة."}</p>
              )}
            </div>
          )}

          {history.length > 0 && (
            <div className="border-t border-[var(--border-hairline)] pt-4">
              <div className="mb-2 text-xs font-medium text-[var(--ink-muted)]">آخر العمليات المحلولة</div>
              <div className="flex flex-col divide-y divide-[var(--border-hairline)]">
                {history.map((h) => (
                  <button
                    key={h.expr}
                    onClick={() => {
                      setExpr(h.expr);
                      handleSolve(h.expr);
                    }}
                    className="flex items-center justify-between gap-3 py-2 text-right text-xs hover:text-[var(--accent)]"
                  >
                    <span dir="ltr" className="truncate font-mono text-[var(--ink-secondary)]">
                      {h.expr}
                    </span>
                    <span className="shrink-0 font-mono font-medium tabular-nums text-[var(--ink-primary)]">
                      {h.answer}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleFactSearch();
            }}
            className="flex gap-2"
          >
            <input
              value={factQuery}
              onChange={(e) => setFactQuery(e.target.value)}
              placeholder="اسأل عن عاصمة دولة أو عملتها أو عنصر كيميائي..."
              className="flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
            >
              <Search className="h-3.5 w-3.5" />
              بحث
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {FACT_EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => handleFactSearch(ex)}
                className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
              >
                {ex}
              </button>
            ))}
          </div>

          {factSearched && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              {factResult ? (
                <>
                  <p className="text-sm font-medium text-[var(--ink-primary)]">{factResult.text}</p>
                  <p className="mt-2 text-xs text-[var(--ink-muted)]">المصدر: {factResult.source}</p>
                </>
              ) : (
                <p className="text-sm text-[var(--ink-secondary)]">
                  لم أجد مطابقة دقيقة في الفهرس المحلي. جرّب صياغة مثل «عاصمة فرنسا» أو «عنصر الأكسجين».
                </p>
              )}
            </div>
          )}

          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            تضم القاعدة المحلية بيانات الدول والعواصم والقارات والعملات ورموز ISO من GeoNames، بالإضافة إلى عناصر الجدول الدوري من PubChem ومعلومات معرفية مختارة تعمل بالكامل دون إنترنت.
          </p>
        </>
      )}
    </div>
  );
};
