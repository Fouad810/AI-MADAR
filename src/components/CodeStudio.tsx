import React, { useState } from "react";
import { Check, CheckCircle2, Code2, Copy, Download, Eye } from "lucide-react";
import { CODE_TEMPLATES } from "@/src/lib/code-templates";
import type { CodeArtifact } from "@/src/types/madar";

interface CodeStudioProps {
  artifact: CodeArtifact;
  onChange: (next: CodeArtifact) => void;
  onNotify: (msg: string) => void;
}

export const CodeStudio: React.FC<CodeStudioProps> = ({ artifact, onChange, onNotify }) => {
  const [view, setView] = useState<"preview" | "code">("preview");
  const [syntaxStatus, setSyntaxStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCheckSyntax = () => {
    try {
      if (artifact.language === "javascript") {
        new Function(artifact.code);
      } else {
        const scriptMatches = [...artifact.code.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)];
        for (const m of scriptMatches) {
          if (m[1].trim()) new Function(m[1]);
        }
      }
      setSyntaxStatus({ ok: true, msg: "الصياغة البرمجية سليمة ولا توجد أخطاء نحوية." });
    } catch (e) {
      setSyntaxStatus({
        ok: false,
        msg: "يوجد خطأ نحوي: " + (e instanceof Error ? e.message : String(e)),
      });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(artifact.code);
      setCopied(true);
      onNotify("تم نسخ الشيفرة إلى الحافظة.");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      onNotify("تعذر النسخ التلقائي.");
    }
  };

  const handleDownload = () => {
    const ext = artifact.language === "html" ? "html" : "js";
    const blob = new Blob([artifact.code], {
      type: artifact.language === "html" ? "text/html;charset=utf-8" : "text/javascript;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `madar-code-${Date.now()}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify(`تم تنزيل الملف بصيغة .${ext}`);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[var(--ink-primary)]">{artifact.title}</h3>
        <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-surface-muted)] p-1">
          <button
            onClick={() => setView("preview")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
              view === "preview"
                ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            معاينة حية
          </button>
          <button
            onClick={() => setView("code")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
              view === "code"
                ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            المحرر
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CODE_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            onClick={() => {
              onChange({
                id: "tpl-" + tpl.id,
                title: tpl.title,
                language: tpl.language,
                code: tpl.code,
                createdAt: Date.now(),
              });
              setSyntaxStatus(null);
            }}
            className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] whitespace-nowrap shrink-0"
          >
            {tpl.label}
          </button>
        ))}
      </div>

      {view === "preview" ? (
        <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-white">
          <iframe
            title={artifact.title}
            sandbox="allow-scripts"
            srcDoc={
              artifact.language === "html"
                ? artifact.code
                : `<!doctype html><html dir="rtl"><body style="font-family:monospace;padding:20px">هذا ملف JavaScript مستقل — يمكنك فحصه أو تنزيله من المحرر.</body></html>`
            }
            className="h-[430px] w-full border-0"
          />
        </div>
      ) : (
        <textarea
          dir="ltr"
          spellCheck={false}
          value={artifact.code}
          onChange={(e) => {
            onChange({ ...artifact, code: e.target.value });
            setSyntaxStatus(null);
          }}
          className="madar-scroll h-[430px] w-full rounded-xl border border-[var(--border-hairline)] bg-[#1e1c19] p-4 font-mono text-xs leading-6 text-[#f0ebe3]"
        />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={handleCheckSyntax}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          فحص الصياغة
        </button>
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "تم النسخ" : "نسخ الكود"}
        </button>
        <button
          onClick={handleDownload}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          تنزيل الملف
        </button>
      </div>

      {syntaxStatus && (
        <p
          className={`rounded-lg px-3 py-2 text-xs ${
            syntaxStatus.ok
              ? "bg-[var(--success-soft)] text-[var(--success)]"
              : "bg-[var(--danger-soft)] text-[var(--danger)]"
          }`}
        >
          {syntaxStatus.msg}
        </p>
      )}
    </div>
  );
};
