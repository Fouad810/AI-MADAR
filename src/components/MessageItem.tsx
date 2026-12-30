import React, { useState } from "react";
import { ArrowUp, Brain, Check, ChevronDown, ChevronUp, Copy, HelpCircle, RotateCw, Wrench } from "lucide-react";
import {
  InlineCodeArtifact,
  InlineDesignArtifact,
  InlineGameArtifact,
  InlineImageArtifact,
  InlineVideoArtifact,
} from "@/src/components/InlineArtifacts";
import { MadarLogo } from "@/src/components/MadarLogo";
import { formatBigNumberAr } from "@/src/lib/mega-brain";
import type {
  ChatMessage,
  InlineBuiltCode,
  InlineBuiltDesign,
  InlineBuiltGame,
  InlineBuiltImage,
  InlineBuiltVideo,
} from "@/src/types/madar";

const DIALECT_NAMES: Record<string, string> = {
  auto: "تلقائي",
  saudi: "سعودي",
  gulf: "خليجي",
  egyptian: "مصري",
  levantine: "شامي",
  msa: "فصحى مبسطة",
};

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-[var(--ink-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

interface ThinkingBubbleProps {
  steps: string[];
  visibleCount: number;
}

export const ThinkingBubble: React.FC<ThinkingBubbleProps> = ({ steps, visibleCount }) => {
  const shown = steps.slice(0, Math.max(1, visibleCount));

  return (
    <div className="animate-madar-in flex items-start gap-3" aria-live="polite" aria-label="جاري التفكير">
      <div className="mt-1 shrink-0">
        <MadarLogo className="h-6 w-6 text-[var(--accent)] animate-madar-spin-slow" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]/70 px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs font-medium">
            <Brain className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
            <span className="madar-thinking-text">جاري التفكير في رسالتك</span>
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="madar-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              <span className="madar-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              <span className="madar-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            </span>
          </div>

          <div className="mt-2.5 space-y-1.5 border-r border-[var(--border-strong)] pr-3 text-xs leading-6 text-[var(--ink-secondary)]">
            {shown.map((step, i) => (
              <div key={i} className="animate-madar-in">
                {step}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

interface MessageItemProps {
  message: ChatMessage;
  userRules?: string[];
  onRegenerate: (message: ChatMessage) => void;
  onSaveArtifact: (
    messageId: string,
    patch: {
      builtGame?: InlineBuiltGame;
      builtVideo?: InlineBuiltVideo;
      builtCode?: InlineBuiltCode;
      builtDesign?: InlineBuiltDesign;
      builtImage?: InlineBuiltImage;
    }
  ) => void;
  onNotify: (msg: string) => void;
  onAnswerQuestion?: (answer: string) => void;
}

export const MessageItem: React.FC<MessageItemProps> = ({
  message,
  userRules,
  onRegenerate,
  onSaveArtifact,
  onNotify,
  onAnswerQuestion,
}) => {
  const [copied, setCopied] = useState(false);
  const [showThinking, setShowThinking] = useState(false);
  const [customAnswer, setCustomAnswer] = useState("");
  const [pickedOption, setPickedOption] = useState<string | null>(null);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      onNotify("تم نسخ الرد.");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      onNotify("تعذر النسخ التلقائي.");
    }
  };

  if (message.role === "user") {
    return (
      <div className="animate-madar-in flex justify-start">
        <div className="max-w-[85%] rounded-2xl bg-[var(--bg-surface-muted)] px-4 py-3 text-[0.95rem] leading-7 text-[var(--ink-primary)] sm:max-w-[76%]">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  const paragraphs = message.content.split(/\n{2,}/);
  const dialectLabel = message.dialect ? DIALECT_NAMES[message.dialect] || message.dialect : "";
  const showCombo = message.combinationSpace && message.combinationSpace > 1000;
  const hasThinking = Boolean(message.thinkingSteps && message.thinkingSteps.length > 0);
  const secondsLabel =
    typeof message.thinkingMs === "number" && message.thinkingMs > 0
      ? `(${(message.thinkingMs / 1000).toFixed(1)} ث)`
      : "";

  return (
    <div className="animate-madar-in group flex items-start gap-3">
      <div className="mt-1 shrink-0">
        <MadarLogo className="h-6 w-6 text-[var(--ink-primary)]" />
      </div>
      <div className="min-w-0 flex-1">
        {hasThinking && (
          <div className="mb-2.5">
            <button
              onClick={() => setShowThinking((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
              aria-expanded={showThinking}
            >
              <Brain className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>فكّرت في رسالتك {secondsLabel}</span>
              {showThinking ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showThinking && (
              <div className="animate-madar-in mt-1.5 space-y-1.5 border-r border-[var(--border-strong)] pr-3 text-xs leading-6 text-[var(--ink-secondary)]">
                {message.thinkingSteps!.map((step, i) => (
                  <p key={i}>{step}</p>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="madar-prose text-[var(--ink-primary)]">
          {paragraphs.map((block, i) => (
            <p key={i} className="whitespace-pre-wrap break-words">
              {renderInlineBold(block)}
            </p>
          ))}
        </div>

        {message.toolsUsed && message.toolsUsed.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5" aria-label="أدوات MCP المستخدمة">
            {message.toolsUsed.map((tool, idx) => (
              <span
                key={`${tool.name}-${idx}`}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]"
              >
                <Wrench className="h-3 w-3 shrink-0" />
                <span>{tool.labelAr}</span>
              </span>
            ))}
          </div>
        )}

        {message.inlineArtifactKind === "game" && message.inlineArtifactPrompt && (
          <InlineGameArtifact
            prompt={message.inlineArtifactPrompt}
            savedGame={message.builtGame}
            userRules={userRules}
            onSave={(builtGame) => onSaveArtifact(message.id, { builtGame })}
            onNotify={onNotify}
          />
        )}

        {message.inlineArtifactKind === "video" && message.inlineArtifactPrompt && (
          <InlineVideoArtifact
            prompt={message.inlineArtifactPrompt}
            initialRatio={message.inlineArtifactRatio || "16:9"}
            mode={message.inlineArtifactMode || "cinema"}
            savedVideo={message.builtVideo}
            userRules={userRules}
            onSave={(builtVideo) => onSaveArtifact(message.id, { builtVideo })}
            onNotify={onNotify}
          />
        )}

        {message.inlineArtifactKind === "code" && message.inlineArtifactPrompt && (
          <InlineCodeArtifact
            prompt={message.inlineArtifactPrompt}
            savedCode={message.builtCode}
            userRules={userRules}
            onSave={(builtCode) => onSaveArtifact(message.id, { builtCode })}
            onNotify={onNotify}
          />
        )}

        {message.inlineArtifactKind === "design" && message.inlineArtifactPrompt && (
          <InlineDesignArtifact
            prompt={message.inlineArtifactPrompt}
            savedDesign={message.builtDesign}
            userRules={userRules}
            onSave={(builtDesign) => onSaveArtifact(message.id, { builtDesign })}
            onConvertToGame={onAnswerQuestion}
            onNotify={onNotify}
          />
        )}

        {message.inlineArtifactKind === "image" && message.inlineArtifactPrompt && (
          <InlineImageArtifact
            prompt={message.inlineArtifactPrompt}
            initialAspect={message.inlineArtifactAspect || "1:1"}
            savedImage={message.builtImage}
            onSave={(builtImage) => onSaveArtifact(message.id, { builtImage })}
            onNotify={onNotify}
          />
        )}

        {message.followUpQuestions && message.followUpQuestions.length > 0 && onAnswerQuestion && (
          <div className="mt-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]/55 p-3.5">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
              <HelpCircle className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{message.followUpTitle || "اختر إجابة أو اكتب اللي تبيه بالأسفل:"}</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {message.followUpQuestions.slice(0, 4).map((q, idx) => {
                const isPicked = pickedOption === q;
                return (
                  <button
                    key={`${idx}-${q}`}
                    type="button"
                    onClick={() => {
                      setPickedOption(q);
                      onAnswerQuestion(q);
                    }}
                    className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-right text-xs leading-5 transition-colors ${
                      isPicked
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink-primary)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--accent)]/55 hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                        isPicked
                          ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                          : "bg-[var(--bg-surface-muted)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {isPicked ? <Check className="h-3 w-3" /> : idx + 1}
                    </span>
                    <span className="flex-1">{q}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <input
                type="text"
                value={customAnswer}
                onChange={(e) => setCustomAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && customAnswer.trim()) {
                    const ans = customAnswer.trim();
                    setCustomAnswer("");
                    setPickedOption(ans);
                    onAnswerQuestion(ans);
                  }
                }}
                placeholder="أو اكتب اللي تبيه هنا..."
                className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!customAnswer.trim()) return;
                  const ans = customAnswer.trim();
                  setCustomAnswer("");
                  setPickedOption(ans);
                  onAnswerQuestion(ans);
                }}
                disabled={!customAnswer.trim()}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-35"
                aria-label="إرسال إجابتك"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-muted)]">
          <div className="flex items-center gap-1">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] whitespace-nowrap shrink-0"
              title="نسخ الرد"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[var(--success)]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? "تم" : "نسخ"}</span>
            </button>
            {message.userQuery && (
              <button
                onClick={() => onRegenerate(message)}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] whitespace-nowrap shrink-0"
                title="اختر صياغة عشوائية جديدة"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>صياغة أخرى</span>
              </button>
            )}
          </div>
          {message.moodLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true">·</span>
              <span>شعور: {message.moodLabel}</span>
            </span>
          )}
          {dialectLabel && (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span aria-hidden="true">·</span>
              <span>{dialectLabel}</span>
            </span>
          )}
          {showCombo && (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span aria-hidden="true">·</span>
              <span>{formatBigNumberAr(message.combinationSpace!)} صيغة</span>
            </span>
          )}
          {message.factSource && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true">·</span>
              <span>المصدر: {message.factSource}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
