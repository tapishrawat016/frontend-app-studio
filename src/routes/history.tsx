import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download } from "lucide-react";
import { useFocus } from "@/lib/focus-store";
import { fmtDur, startOfDay, stats, type Outcome } from "@/lib/focus-core";
import { SessionRow } from "@/components/SessionRow";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "History — FocusFlow" }, { name: "description", content: "Review your past focus and break sessions." }] }),
  component: HistoryPage,
});

const ranges = [
  { id: "today", label: "Today" }, { id: "yesterday", label: "Yesterday" },
  { id: "7", label: "Last 7 days" }, { id: "30", label: "Last 30 days" }, { id: "all", label: "All" },
] as const;
type Range = (typeof ranges)[number]["id"];

function HistoryPage() {
  const f = useFocus();
  const [range, setRange] = useState<Range>("7");
  const [preset, setPreset] = useState("all");
  const [outcome, setOutcome] = useState<"all" | Outcome>("all");

  const today = startOfDay(f.now), day = 86400000;
  const [from, to] = range === "today" ? [today, Infinity] : range === "yesterday" ? [today - day, today]
    : range === "7" ? [today - 6 * day, Infinity] : range === "30" ? [today - 29 * day, Infinity] : [0, Infinity];
  const list = f.sessions.filter((s) => s.startedAt >= from && s.startedAt < to
    && (preset === "all" || s.presetId === preset) && (outcome === "all" || s.outcome === outcome));
  const sum = stats(list, 0);

  const groups = new Map<string, typeof list>();
  for (const s of list) {
    const k = new Date(s.startedAt).toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });
    groups.set(k, [...(groups.get(k) ?? []), s]);
  }

  const exportCsv = () => {
    const rows = [["start", "end", "preset", "phase", "configured_min", "actual_min", "outcome"],
      ...list.map((s) => [new Date(s.startedAt).toISOString(), new Date(s.endedAt).toISOString(), s.presetName, s.phase,
        (s.configuredMs / 60000).toFixed(1), (s.elapsedMs / 60000).toFixed(1), s.outcome])];
    const blob = new Blob([rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "focusflow-history.csv"; a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">History</h1>
          <p className="mt-1 text-muted-foreground">{sum.completed} completed focus sessions · {fmtDur(sum.focusMs)} focused</p>
        </div>
        <button onClick={exportCsv} disabled={!list.length} className="inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm disabled:opacity-40">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {ranges.map((r) => (
          <button key={r.id} onClick={() => setRange(r.id)}
            className={cn("rounded-full border px-4 py-1.5 text-sm", range === r.id ? "border-foreground bg-foreground text-background" : "hover:border-foreground")}>
            {r.label}
          </button>
        ))}
        <select aria-label="Filter by preset" value={preset} onChange={(e) => setPreset(e.target.value)} className="rounded-full border bg-card px-3 py-1.5 text-sm">
          <option value="all">All presets</option>
          {f.presets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select aria-label="Filter by outcome" value={outcome} onChange={(e) => setOutcome(e.target.value as typeof outcome)} className="rounded-full border bg-card px-3 py-1.5 text-sm">
          <option value="all">All outcomes</option>
          <option value="completed">Completed</option>
          <option value="interrupted">Interrupted</option>
          <option value="skipped">Skipped</option>
        </select>
      </div>

      {groups.size === 0 ? (
        <div className="rounded-3xl bg-card p-12 text-center text-muted-foreground shadow-sm">No sessions in this view yet.</div>
      ) : (
        [...groups].map(([k, items]) => (
          <section key={k} className="rounded-3xl bg-card p-6 shadow-sm">
            <h2 className="font-display text-lg">{k}</h2>
            <ul className="mt-2 divide-y">{items.map((s) => <SessionRow key={s.id} s={s} />)}</ul>
          </section>
        ))
      )}

      {f.sessions.length > 0 && (
        <button onClick={() => confirm("Delete all session history?") && f.clearHistory()} className="text-sm text-destructive hover:underline">
          Clear all history
        </button>
      )}
    </div>
  );
}
