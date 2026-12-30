import React, { useState } from "react";
import { Download, ExternalLink, Plane, Plus, Trash2 } from "lucide-react";
import type { TravelDraft } from "@/src/types/madar";

interface TravelStudioProps {
  drafts: TravelDraft[];
  onSaveDrafts: (next: TravelDraft[]) => void;
  onNotify: (msg: string) => void;
}

export const TravelStudio: React.FC<TravelStudioProps> = ({ drafts, onSaveDrafts, onNotify }) => {
  const [origin, setOrigin] = useState("الرياض");
  const [destination, setDestination] = useState("طوكيو");
  const [tripType, setTripType] = useState<"oneway" | "roundtrip">("roundtrip");
  const [departureDate, setDepartureDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [adults, setAdults] = useState(1);
  const [flexible, setFlexible] = useState(true);
  const [notes, setNotes] = useState("");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin.trim() || !destination.trim()) {
      onNotify("اكتب مدينة الانطلاق والوجهة أولًا.");
      return;
    }
    const item: TravelDraft = {
      id: "trip-" + Date.now(),
      origin: origin.trim(),
      destination: destination.trim(),
      tripType,
      departureDate: flexible ? "" : departureDate,
      returnDate: flexible || tripType === "oneway" ? "" : returnDate,
      adults,
      flexible,
      notes: notes.trim(),
      createdAt: Date.now(),
    };
    onSaveDrafts([item, ...drafts]);
    setNotes("");
    onNotify("تم حفظ مسودة الرحلة محليًا.");
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(drafts, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "madar-travel-plans.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify("تم تنزيل خطط السفر بصيغة JSON.");
  };

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={handleSave} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
            من
            <input
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
            إلى
            <input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
            نوع الرحلة
            <select
              value={tripType}
              onChange={(e) => setTripType(e.target.value as "oneway" | "roundtrip")}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              <option value="roundtrip">ذهاب وعودة</option>
              <option value="oneway">ذهاب فقط</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
            المسافرون
            <input
              type="number"
              min={1}
              max={9}
              value={adults}
              onChange={(e) => setAdults(Math.max(1, Math.min(9, Number(e.target.value) || 1)))}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm tabular-nums text-[var(--ink-primary)]"
            />
          </label>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
          <input
            type="checkbox"
            checked={flexible}
            onChange={(e) => setFlexible(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          التاريخ مرن (لم أحدد موعد السفر بعد)
        </label>

        {!flexible && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
              تاريخ الذهاب
              <input
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
              />
            </label>
            {tripType === "roundtrip" && (
              <label className="flex flex-col gap-1 text-xs text-[var(--ink-secondary)]">
                تاريخ العودة
                <input
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
                />
              </label>
            )}
          </div>
        )}

        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="ملاحظاتك أو الأماكن التي تود زيارتها..."
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            حفظ المسودة
          </button>
          <a
            href={`https://www.google.com/travel/flights?q=${encodeURIComponent(`flights from ${origin} to ${destination}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            بحث الرحلات
          </a>
          {drafts.length > 0 && (
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              تصدير JSON
            </button>
          )}
        </div>
      </form>

      <div className="border-t border-[var(--border-hairline)] pt-4">
        <h4 className="mb-2 text-xs font-medium text-[var(--ink-muted)]">الخطط المحفوظة محليًا ({drafts.length})</h4>
        {drafts.length === 0 ? (
          <p className="text-xs text-[var(--ink-muted)]">لا توجد مسودات رحلات محفوظة حتى الآن.</p>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {drafts.map((d) => (
              <div key={d.id} className="flex items-start justify-between gap-3 py-3">
                <div className="text-xs">
                  <div className="flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
                    <Plane className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {d.origin} ← {d.destination}
                  </div>
                  <div className="mt-1 text-[var(--ink-muted)] tabular-nums">
                    {d.tripType === "roundtrip" ? "ذهاب وعودة" : "ذهاب فقط"} · {d.adults} مسافر ·{" "}
                    {d.flexible ? "تاريخ مرن" : d.departureDate || "غير محدد"}
                  </div>
                  {d.notes && <p className="mt-1 text-[var(--ink-secondary)]">{d.notes}</p>}
                </div>
                <button
                  onClick={() => onSaveDrafts(drafts.filter((x) => x.id !== d.id))}
                  className="rounded p-1 text-[var(--ink-muted)] hover:text-[var(--danger)]"
                  aria-label="حذف المسودة"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
