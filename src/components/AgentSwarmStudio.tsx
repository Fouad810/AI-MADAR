import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Play,
  RotateCw,
  Wrench,
} from "lucide-react";
import { AGENT_DIVISIONS, GAME_AGENTS, SWARM_TOTAL_AGENTS } from "@/src/lib/agent-swarm";
import { authFetch } from "@/src/lib/auth-fetch";
import { htmlNeedsThree, hydrateThreeHtml } from "@/src/lib/three-hydrator";
import type { CodeArtifact, GameSpec } from "@/src/types/madar";

type SwarmViewTab = "play" | "blueprint" | "code" | "agents";

interface GameBlueprint {
  title: string;
  genre: string;
  coreLoop: string;
  uniqueMechanic: string;
  controls: string;
  visualStyle: string;
  palette: {
    bg: string;
    primary: string;
    secondary: string;
    accent: string;
    danger: string;
  };
  audioTheme: string;
  winCondition: string;
  loseCondition: string;
  levelPlan: string[];
}

interface QAReport {
  ok: boolean;
  syntaxOk: boolean;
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

interface BuiltGameResult {
  title: string;
  genre: string;
  seed: number;
  blueprint: GameBlueprint;
  html: string;
  lineCount: number;
  qaReport: QAReport;
  repairedRounds: number;
}

interface AgentSwarmStudioProps {
  spec: GameSpec;
  initialPrompt?: string;
  autoBuildTrigger?: number;
  onApplyGame: (next: GameSpec) => void;
  onOpenCode?: (artifact: CodeArtifact) => void;
  onNotify: (msg: string) => void;
}

const EXAMPLE_IDEAS = [
  "لعبة سباق سيارات ليلية في مدينة نيون مع نيترو ومطبات وسيارات تتجاوزها",
  "لعبة كرة قدم ثنائية الأبعاد 1 ضد 1 ضد ذكاء اصطناعي مع تسديد وأهداف",
  "لعبة أوبي باركور ملونة مثل روبلوكس بمنصات متحركة وعصي دوارة ولافا و4 مراحل",
  "لعبة دفاع وقتال ضد موجات زومبي بمسدسات ورشاش وطلقات سريعة",
];

function getAgentStatus(
  id: number,
  stage: string,
  running: boolean,
  hasResult: boolean
): "idle" | "active" | "done" {
  if (hasResult && !running) return "done";
  if (!running) return "idle";
  if (stage === "blueprint") {
    if (id <= 500) return "active";
    return "idle";
  }
  if (stage === "coding") {
    if (id <= 500) return "done";
    if (id <= 1650) return "active";
    return "idle";
  }
  if (stage === "qa" || stage === "qa_repair") {
    if (id <= 1650) return "done";
    return "active";
  }
  if (stage === "done") return "done";
  return "idle";
}

export const AgentSwarmStudio: React.FC<AgentSwarmStudioProps> = ({
  initialPrompt = "",
  autoBuildTrigger = 0,
  onOpenCode,
  onNotify,
}) => {
  const [prompt, setPrompt] = useState(
    initialPrompt || "لعبة سباق سيارات ليلية في مدينة نيون مع نيترو ومطبات وتجاوز سيارات"
  );
  const [modifyPrompt, setModifyPrompt] = useState("");
  const [selectedDivision, setSelectedDivision] = useState<string>("all");
  const [viewTab, setViewTab] = useState<SwarmViewTab>("agents");
  const [running, setRunning] = useState(false);
  const [repairing, setRepairing] = useState(false);
  const [stage, setStage] = useState<string>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [runtimeErrors, setRuntimeErrors] = useState<string[]>([]);
  const [blueprint, setBlueprint] = useState<GameBlueprint | null>(null);
  const [repairLog, setRepairLog] = useState<string[]>([]);
  const [builtGame, setBuiltGame] = useState<BuiltGameResult | null>(null);
  const [hydratedHtml, setHydratedHtml] = useState<string>("");
  const [hydratingThree, setHydratingThree] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    const raw = builtGame?.html;
    if (!raw) {
      setHydratedHtml("");
      setHydratingThree(false);
      return;
    }
    if (!htmlNeedsThree(raw)) {
      setHydratedHtml(raw);
      setHydratingThree(false);
      return;
    }
    let cancelled = false;
    setHydratingThree(true);
    hydrateThreeHtml(raw)
      .then((ready) => {
        if (!cancelled) {
          setHydratedHtml(ready);
          setHydratingThree(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHydratedHtml(raw);
          setHydratingThree(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [builtGame?.html]);

  const abortRef = useRef<AbortController | null>(null);
  const lastTriggerRef = useRef<number>(0);

  // Elapsed build timer while the AI pipeline creates & tests the game
  useEffect(() => {
    if (!running && !repairing) return;
    const t0 = Date.now();
    setElapsedSec(0);
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - t0) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [running, repairing]);

  // Listen for runtime errors reported by the generated game's sandboxed iframe
  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (ev.data && ev.data.type === "madar-game-error" && typeof ev.data.message === "string") {
        setRuntimeErrors((prev) =>
          prev.includes(ev.data.message) ? prev : [...prev.slice(-4), ev.data.message]
        );
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // Sync incoming prompt from chat
  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      setPrompt(initialPrompt.trim());
    }
  }, [initialPrompt]);

  const runRealBuild = async (overridePrompt?: string) => {
    const targetPrompt = (overridePrompt ?? prompt).trim();
    if (!targetPrompt) {
      onNotify("اكتب وصف اللعبة أولاً.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setRunning(true);
    setErrorMsg("");
    setRuntimeErrors([]);
    setRepairLog([]);
    setBlueprint(null);
    setBuiltGame(null);
    setProgress(6);
    setStage("blueprint");
    setStatusMessage("بدء تشغيل فريق الـ 4,950 وكيل (التصميم 3D والواقعية السينمائية والألعاب) لبناء لعبة أصلية من الصفر...");
    setViewTab("agents");

    try {
      const response = await authFetch("/api/swarm/build-game", {
        method: "POST",
        body: JSON.stringify({
          prompt: targetPrompt,
          variationNote: builtGame ? `اصنع تصميمًا وميكانيكا جديدة مختلفة عن «${builtGame.title}».` : "",
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({ error: "تعذر الاتصال بخادم البناء." }));
        throw new Error(errData.error || `خطأ خادم (${response.status})`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("المتصفح لم يدعم قراءة البث المباشر.");

      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          let event: Record<string, unknown>;
          try {
            event = JSON.parse(trimmed);
          } catch {
            continue;
          }

          if (typeof event.progress === "number") setProgress(event.progress);
          if (typeof event.message === "string") setStatusMessage(event.message);

          if (event.type === "stage" && typeof event.stage === "string") {
            setStage(event.stage);
          } else if (event.type === "blueprint" && event.blueprint) {
            setBlueprint(event.blueprint as GameBlueprint);
            setStage("coding");
          } else if (event.type === "qa_repair" && Array.isArray(event.issues)) {
            setStage("qa_repair");
            const round = Number(event.round || 1);
            setRepairLog((prev) => [
              ...prev,
              `جولة إصلاح ${round}: ${(event.issues as string[]).join(" · ")}`,
            ]);
          } else if (event.type === "done" && event.game) {
            const game = event.game as BuiltGameResult;
            setBuiltGame(game);
            setBlueprint(game.blueprint);
            setStage("done");
            setProgress(100);
            setViewTab("play");
            onNotify(
              game.qaReport.ok
                ? `تم بناء واختبار «${game.title}» (${game.lineCount} سطر كود)!`
                : `تم بناء «${game.title}» مع بعض الملاحظات.`
            );
          } else if (event.type === "error") {
            throw new Error(String(event.error || "تعذر إكمال البناء."));
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        setStatusMessage("تم إيقاف البناء.");
        setStage("idle");
      } else {
        const msg = (err as Error).message || "حدث خطأ غير متوقع.";
        setErrorMsg(msg);
        setStatusMessage("");
        setStage("idle");
        onNotify(msg);
      }
    } finally {
      setRunning(false);
    }
  };

  // Auto-trigger real build when launched from chat ("سوي لعبة ...")
  useEffect(() => {
    if (autoBuildTrigger > 0 && autoBuildTrigger !== lastTriggerRef.current && initialPrompt.trim()) {
      lastTriggerRef.current = autoBuildTrigger;
      runRealBuild(initialPrompt.trim());
    }
  }, [autoBuildTrigger, initialPrompt]);

  const handleRepairOrModify = async (issueText: string) => {
    if (!builtGame || !issueText.trim() || repairing || running) return;
    setRepairing(true);
    setErrorMsg("");
    setStatusMessage(`الوكلاء يعالجون: «${issueText.trim()}» ويُعيدون اختبار الكود...`);

    try {
      const res = await authFetch("/api/swarm/repair-game", {
        method: "POST",
        body: JSON.stringify({
          html: builtGame.html,
          issue: issueText.trim(),
          title: builtGame.title,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذر إصلاح اللعبة.");

      setRuntimeErrors([]);
      setModifyPrompt("");
      setBuiltGame((prev) =>
        prev
          ? {
              ...prev,
              seed: prev.seed + 1,
              html: data.html,
              lineCount: data.lineCount,
              qaReport: data.qaReport,
              repairedRounds: prev.repairedRounds + 1,
            }
          : prev
      );
      setRepairLog((prev) => [...prev, `تعديل/إصلاح: ${issueText.trim()}`]);
      setStatusMessage("تم تحديث اللعبة وإعادة اختبارها بنجاح.");
      setViewTab("play");
      onNotify("تم إصلاح وتحديث اللعبة!");
    } catch (err) {
      const msg = (err as Error).message || "فشل الإصلاح.";
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setRepairing(false);
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setRunning(false);
  };

  const handleExport = async () => {
    if (!builtGame) return;
    let exportHtml = builtGame.html;
    if (htmlNeedsThree(exportHtml)) {
      try {
        exportHtml = await hydrateThreeHtml(exportHtml);
      } catch {
        exportHtml = builtGame.html;
      }
    }
    const blob = new Blob([exportHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `madar-game-${builtGame.seed}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify("تم تنزيل اللعبة الكاملة كملف HTML مستقل.");
  };

  const handleCopyCode = async () => {
    if (!builtGame) return;
    try {
      await navigator.clipboard.writeText(builtGame.html);
      setCopiedCode(true);
      onNotify("تم نسخ كود اللعبة الكامل.");
      setTimeout(() => setCopiedCode(false), 1500);
    } catch {
      onNotify("تعذر النسخ التلقائي.");
    }
  };

  const handleOpenInCodeLab = () => {
    if (!builtGame || !onOpenCode) return;
    onOpenCode({
      id: "ai-game-" + builtGame.seed,
      title: builtGame.title,
      language: "html",
      code: builtGame.html,
      createdAt: Date.now(),
    });
  };

  const visibleAgents = useMemo(() => {
    return selectedDivision === "all"
      ? GAME_AGENTS
      : GAME_AGENTS.filter((a) => a.division === selectedDivision);
  }, [selectedDivision]);

  const doneCount = useMemo(() => {
    return GAME_AGENTS.reduce(
      (sum, a) => sum + (getAgentStatus(a.id, stage, running, Boolean(builtGame)) === "done" ? a.squadSize : 0),
      0
    );
  }, [stage, running, builtGame]);

  const formatTimer = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-[var(--ink-primary)]">
            فريق الـ 4,950 وكيل — بناء حقيقي للتصميم 3D والواقعية السينمائية والألعاب
          </h3>
          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
            {running || repairing ? `${formatTimer(elapsedSec)} · ` : ""}
            {doneCount.toLocaleString("en-US")}/{SWARM_TOTAL_AGENTS.toLocaleString("en-US")}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
          يكتب لك لعبة حقيقية كاملة ومخصصة تمامًا لوصفك (سباق سيارات، كرة قدم، أوبي، زومبي، إلخ) بدون قوالب جاهزة، ثم يختبر الكود آليًا ويصلح أي خطأ قبل أن يعرضها لك. قد يستغرق البناء 15–35 ثانية لجودة أعلى.
        </p>
      </div>

      {/* Prompt & Controls */}
      <div className="flex flex-col gap-2.5">
        <textarea
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="اوصف اللعبة التي تبيها بالضبط (النوع، الأجواء، الأعداء، المراحل، التحكم)..."
          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)]"
        />
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLE_IDEAS.map((idea, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setPrompt(idea)}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              {idea.split(" ").slice(0, 4).join(" ")}…
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!running ? (
            <button
              onClick={() => runRealBuild()}
              disabled={repairing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" />
              {builtGame ? "بناء لعبة جديدة مختلفة من الصفر" : "ابنِ اللعبة واختبرها الآن"}
            </button>
          ) : (
            <button
              onClick={handleStop}
              className="rounded-lg border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-2 text-xs font-medium text-[var(--danger)] whitespace-nowrap shrink-0"
            >
              إيقاف البناء
            </button>
          )}
          {builtGame && !running && (
            <>
              <button
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                تنزيل HTML
              </button>
              {onOpenCode && (
                <button
                  onClick={handleOpenInCodeLab}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  تعديل في المختبر
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Live Pipeline Progress */}
      {(running || repairing || statusMessage) && (
        <div className="flex flex-col gap-1.5">
          {(running || repairing) && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${repairing ? 88 : progress}%` }}
              />
            </div>
          )}
          {statusMessage && (
            <p className={`text-xs ${running || repairing ? "madar-thinking-text font-medium" : "text-[var(--ink-secondary)]"}`}>
              {statusMessage}
            </p>
          )}
        </div>
      )}

      {/* Real Error Display (never silently masked) */}
      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-3 text-xs text-[var(--danger)]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="flex-1">{errorMsg}</div>
          <button
            onClick={() => runRealBuild()}
            className="shrink-0 underline font-medium"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {/* Real QA Metrics Strip */}
      {builtGame && (
        <div className="grid grid-cols-2 gap-3 border-y border-[var(--border-hairline)] py-3 text-xs sm:grid-cols-4">
          <div>
            <div className="text-[var(--ink-muted)]">النوع المبني</div>
            <div className="mt-0.5 truncate text-sm font-semibold text-[var(--ink-primary)]">
              {builtGame.genre}
            </div>
          </div>
          <div>
            <div className="text-[var(--ink-muted)]">أسطر الكود</div>
            <div className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--accent)]">
              {builtGame.lineCount} سطر
            </div>
          </div>
          <div>
            <div className="text-[var(--ink-muted)]">فحص البرمجة (QA)</div>
            <div className={`mt-0.5 text-sm font-semibold ${builtGame.qaReport.ok ? "text-[var(--success)]" : "text-[var(--warning)]"}`}>
              {builtGame.qaReport.ok ? "ناجح بدون أخطاء" : `${builtGame.qaReport.issues.length} ملاحظة`}
            </div>
          </div>
          <div>
            <div className="text-[var(--ink-muted)]">جولات الإصلاح</div>
            <div className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
              {builtGame.repairedRounds}
            </div>
          </div>
        </div>
      )}

      {/* View Switcher */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--bg-surface-muted)] p-1 w-fit">
        {builtGame && (
          <>
            <button
              onClick={() => setViewTab("play")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewTab === "play"
                  ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              العب اللعبة
            </button>
            <button
              onClick={() => setViewTab("code")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewTab === "code"
                  ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              الكود ({builtGame.lineCount})
            </button>
          </>
        )}
        {blueprint && (
          <button
            onClick={() => setViewTab("blueprint")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewTab === "blueprint"
                ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            المخطط والاختبارات
          </button>
        )}
        <button
          onClick={() => setViewTab("agents")}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            viewTab === "agents"
              ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          حالة الوكلاء ({SWARM_TOTAL_AGENTS.toLocaleString("en-US")})
        </button>
      </div>

      {/* Playable Real Game + Live Runtime Error Catcher + Direct Modification Bar */}
      {viewTab === "play" && builtGame && (
        <div className="flex flex-col gap-3">
          {runtimeErrors.length > 0 && (
            <div className="flex flex-col gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-3 text-xs text-[var(--danger)]">
              <div className="font-semibold">تم اكتشاف خطأ أثناء تشغيل اللعبة:</div>
              <div className="font-mono text-[11px]" dir="ltr">
                {runtimeErrors[runtimeErrors.length - 1]}
              </div>
              <button
                onClick={() =>
                  handleRepairOrModify(
                    `أصلح هذا الخطأ البرمجي الذي ظهر أثناء التشغيل: ${runtimeErrors.join(" | ")}`
                  )
                }
                disabled={repairing}
                className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[var(--danger)] px-3 py-1.5 font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                <Wrench className="h-3.5 w-3.5" />
                {repairing ? "جاري الإصلاح..." : "أصلح الخطأ تلقائيًا"}
              </button>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[#0b0d14]">
            {hydratingThree ? (
              <div className="flex h-[520px] items-center justify-center text-xs text-slate-300">
                جاري تجهيز محرك WebGL 3D...
              </div>
            ) : (
              <iframe
                key={`${builtGame.seed}-${builtGame.repairedRounds}`}
                title={builtGame.title}
                srcDoc={hydratedHtml || builtGame.html}
                sandbox="allow-scripts"
                className="h-[520px] w-full border-0"
              />
            )}
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]/60 p-3">
            <label className="text-xs font-medium text-[var(--ink-primary)]">
              لاحظت مشكلة أو تبي تطوّر اللعبة؟ اكتب التعديل وسيُعيد الوكلاء كتابتها واختبارها:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={modifyPrompt}
                onChange={(e) => setModifyPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && modifyPrompt.trim()) {
                    handleRepairOrModify(modifyPrompt);
                  }
                }}
                placeholder="مثال: خلّ الحركة أسرع، أو أضف نيترو، أو أصلح تصادم الجدار..."
                className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-primary)]"
              />
              <button
                onClick={() => handleRepairOrModify(modifyPrompt)}
                disabled={!modifyPrompt.trim() || repairing || running}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <RotateCw className={`h-3.5 w-3.5 ${repairing ? "animate-spin" : ""}`} />
                {repairing ? "يصلح..." : "تعديل وإعادة فحص"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Blueprint & Real QA Checks */}
      {viewTab === "blueprint" && blueprint && (
        <div className="flex flex-col gap-4 text-xs">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
              <div className="text-[var(--ink-muted)]">الاسم والنوع</div>
              <div className="mt-1 font-semibold text-[var(--ink-primary)]">{blueprint.title}</div>
              <div className="mt-0.5 text-[var(--ink-secondary)]">{blueprint.genre}</div>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
              <div className="text-[var(--ink-muted)]">الميزة الفريدة</div>
              <div className="mt-1 text-[var(--ink-primary)]">{blueprint.uniqueMechanic}</div>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
              <div className="text-[var(--ink-muted)]">حلقة اللعب</div>
              <div className="mt-1 text-[var(--ink-primary)]">{blueprint.coreLoop}</div>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
              <div className="text-[var(--ink-muted)]">التحكم</div>
              <div className="mt-1 text-[var(--ink-primary)]">{blueprint.controls}</div>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
            <div className="font-semibold text-[var(--ink-primary)] mb-2">خطة المراحل</div>
            <ol className="list-decimal list-inside space-y-1 text-[var(--ink-secondary)]">
              {blueprint.levelPlan.map((lv, i) => (
                <li key={i}>{lv}</li>
              ))}
            </ol>
          </div>

          {builtGame && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
              <div className="font-semibold text-[var(--ink-primary)] mb-2">نتيجة الاختبارات الآلية (QA)</div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {[
                  { label: "سلامة صياغة JS", ok: builtGame.qaReport.syntaxOk },
                  { label: "عنصر Canvas", ok: builtGame.qaReport.hasCanvas },
                  { label: "حلقة لعب متصلة", ok: builtGame.qaReport.hasLoop },
                  { label: "عناصر تحكم", ok: builtGame.qaReport.hasControls },
                  { label: "بدون نوافذ معطلة", ok: builtGame.qaReport.noBlockingDialogs },
                  { label: "بدون روابط خارجية", ok: builtGame.qaReport.noExternalDeps },
                ].map((check) => (
                  <div key={check.label} className="flex items-center gap-1.5">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${check.ok ? "text-[var(--success)]" : "text-[var(--danger)]"}`}
                    />
                    <span className="text-[var(--ink-secondary)]">{check.label}</span>
                  </div>
                ))}
              </div>
              {repairLog.length > 0 && (
                <div className="mt-3 border-t border-[var(--border-hairline)] pt-2 space-y-1 text-[var(--ink-secondary)]">
                  {repairLog.map((r, i) => (
                    <p key={i}>• {r}</p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Inspectable Generated Source Code */}
      {viewTab === "code" && builtGame && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[var(--ink-muted)]">
              كود HTML5 مكتوب خصيصًا للعبة «{builtGame.title}»
            </span>
            <button
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
            >
              {copiedCode ? <Check className="h-3.5 w-3.5 text-[var(--success)]" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCode ? "تم النسخ" : "نسخ الكود"}
            </button>
          </div>
          <pre
            dir="ltr"
            className="madar-scroll max-h-[460px] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] p-3 font-mono text-[11px] leading-5 text-[var(--ink-primary)]"
          >
            {builtGame.html}
          </pre>
        </div>
      )}

      {/* 4,950 Agents Status */}
      {viewTab === "agents" && (
        <>
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--bg-surface-muted)] p-1">
            <button
              onClick={() => setSelectedDivision("all")}
              className={`rounded-md px-2.5 py-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                selectedDivision === "all"
                  ? "bg-[var(--bg-surface)] font-medium text-[var(--ink-primary)] shadow-sm"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              الكل ({SWARM_TOTAL_AGENTS.toLocaleString("en-US")})
            </button>
            {AGENT_DIVISIONS.map((div) => (
              <button
                key={div.id}
                onClick={() => setSelectedDivision(div.id)}
                className={`rounded-md px-2.5 py-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                  selectedDivision === div.id
                    ? "bg-[var(--bg-surface)] font-medium text-[var(--ink-primary)] shadow-sm"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {div.label} ({div.count})
              </button>
            ))}
          </div>

          <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
            {visibleAgents.map((agent) => {
              const st = getAgentStatus(agent.id, stage, running, Boolean(builtGame));
              return (
                <div
                  key={agent.id}
                  className={`flex items-center justify-between gap-3 py-2 text-xs transition-colors ${
                    st === "active" ? "bg-[var(--accent-soft)]/45 px-2 rounded-lg" : ""
                  }`}
                >
                  <div className="min-w-0 flex-1 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {String(agent.id).padStart(2, "0")}
                    </span>
                    <span className="font-semibold text-[var(--ink-primary)]">{agent.name}</span>
                    <span className="text-[var(--ink-muted)]">·</span>
                    <span className="text-[var(--ink-secondary)]">{agent.role}</span>
                  </div>
                  <div className="shrink-0">
                    {st === "done" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
                    ) : st === "active" ? (
                      <span className="madar-thinking-text font-medium">يعمل…</span>
                    ) : (
                      <span className="text-[var(--ink-muted)]">جاهز</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
