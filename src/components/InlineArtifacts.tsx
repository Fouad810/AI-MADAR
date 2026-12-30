import React from "react";

const EmptyArtifact: React.FC<{ prompt: string; label: string }> = ({ prompt, label }) => (
  <div className="mt-3 rounded-xl border border-[var(--border-hairline)] p-4 text-sm">
    <strong>{label}</strong>
    <p className="mt-2 text-[var(--ink-muted)]">{prompt}</p>
  </div>
);

export const InlineGameArtifact: React.FC<any> = (p) => <EmptyArtifact prompt={p.prompt} label="معاينة اللعبة" />;
export const InlineVideoArtifact: React.FC<any> = (p) => <EmptyArtifact prompt={p.prompt} label="معاينة الفيديو" />;
export const InlineCodeArtifact: React.FC<any> = (p) => <EmptyArtifact prompt={p.prompt} label="معاينة الكود" />;
export const InlineDesignArtifact: React.FC<any> = (p) => <EmptyArtifact prompt={p.prompt} label="معاينة التصميم" />;
export const InlineImageArtifact: React.FC<any> = (p) => <EmptyArtifact prompt={p.prompt} label="معاينة الصورة" />;
