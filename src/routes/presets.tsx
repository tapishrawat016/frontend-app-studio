import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Star, Trash2, Pencil, Plus } from "lucide-react";
import { useFocus } from "@/lib/focus-store";
import { MAX_MIN, validMinutes, type Preset } from "@/lib/focus-core";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/presets")({
  head: () => ({ meta: [{ title: "Presets — FocusFlow" }, { name: "description", content: "Create and manage your focus and break timer presets." }] }),
  component: PresetsPage,
});

type Draft = { id?: string; name: string; focusMin: string; breakMin: string; autoStartBreak: boolean; autoStartFocus: boolean };
const empty: Draft = { name: "", focusMin: "25", breakMin: "5", autoStartBreak: false, autoStartFocus: false };

function PresetsPage() {
  const f = useFocus();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [err, setErr] = useState("");

  const edit = (p: Preset) => { setErr(""); setDraft({ ...p, focusMin: String(p.focusMin), breakMin: String(p.breakMin) }); };
  const save = () => {
    if (!draft) return;
    const fm = Number(draft.focusMin), bm = Number(draft.breakMin);
    if (!draft.name.trim()) return setErr("Give the preset a name.");
    if (!validMinutes(fm) || !validMinutes(bm)) return setErr(`Durations must be whole minutes from 1 to ${MAX_MIN}.`);
    f.savePreset({ ...draft, name: draft.name.trim(), focusMin: fm, breakMin: bm });
    setDraft(null);
  };
  const del = (p: Preset) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    if (!f.deletePreset(p.id)) alert(f.presets.length <= 1 ? "You need at least one preset." : "Stop or reset the running timer before deleting this preset.");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">Presets</h1>
          <p className="mt-1 text-muted-foreground">Pick a rhythm that fits the task.</p>
        </div>
        <button onClick={() => { setErr(""); setDraft(empty); }} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">
          <Plus className="h-4 w-4" /> New preset
        </button>
      </div>

      {draft && (
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4 rounded-3xl border-2 border-primary/30 bg-card p-6">
          <h2 className="font-display text-xl">{draft.id ? "Edit preset" : "New preset"}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Name"><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputCls} placeholder="Morning writing" /></Field>
            <Field label="Focus (min)"><input type="number" min={1} max={MAX_MIN} value={draft.focusMin} onChange={(e) => setDraft({ ...draft, focusMin: e.target.value })} className={inputCls} /></Field>
            <Field label="Break (min)"><input type="number" min={1} max={MAX_MIN} value={draft.breakMin} onChange={(e) => setDraft({ ...draft, breakMin: e.target.value })} className={inputCls} /></Field>
          </div>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={draft.autoStartBreak} onChange={(e) => setDraft({ ...draft, autoStartBreak: e.target.checked })} className="accent-primary" /> Auto-start break</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={draft.autoStartFocus} onChange={(e) => setDraft({ ...draft, autoStartFocus: e.target.checked })} className="accent-primary" /> Auto-start focus</label>
          </div>
          {err && <p className="text-sm text-destructive" role="alert">{err}</p>}
          <div className="flex gap-2">
            <button type="submit" className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background">Save preset</button>
            <button type="button" onClick={() => setDraft(null)} className="rounded-full border px-5 py-2 text-sm">Cancel</button>
          </div>
        </form>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {f.presets.map((p) => (
          <li key={p.id} className={cn("rounded-3xl bg-card p-6 shadow-sm", f.activePreset?.id === p.id && "ring-2 ring-primary")}>
            <div className="flex items-start justify-between gap-2">
              <h3 className="min-w-0 truncate font-display text-xl">{p.name}</h3>
              <button onClick={() => f.setDefault(p.id)} aria-label={p.isDefault ? "Default preset" : "Make default"} title={p.isDefault ? "Default" : "Make default"}>
                <Star className={cn("h-5 w-5", p.isDefault ? "fill-primary text-primary" : "text-muted-foreground")} />
              </button>
            </div>
            <p className="mt-3 font-mono text-3xl">{p.focusMin}<span className="text-base text-muted-foreground"> / {p.breakMin} min</span></p>
            <p className="mt-1 text-xs text-muted-foreground">
              {[p.autoStartBreak && "Auto break", p.autoStartFocus && "Auto focus"].filter(Boolean).join(" · ") || "Manual start"}
            </p>
            <div className="mt-5 flex gap-2">
              <button onClick={() => edit(p)} className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm hover:bg-secondary"><Pencil className="h-3.5 w-3.5" /> Edit</button>
              <button onClick={() => del(p)} className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-3 rounded-3xl bg-card p-6 shadow-sm">
        <label htmlFor="goal" className="font-medium">Daily goal</label>
        <input id="goal" type="number" min={1} max={50} value={f.dailyGoal}
          onChange={(e) => { const n = Number(e.target.value); if (n >= 1 && n <= 50) f.setGoal(Math.round(n)); }}
          className={cn(inputCls, "w-24")} />
        <span className="text-sm text-muted-foreground">focus sessions</span>
      </div>
    </div>
  );
}

const inputCls = "w-full rounded-xl border bg-background px-3 py-2 outline-hidden focus:ring-2 focus:ring-ring";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1 text-sm"><span className="font-medium">{label}</span>{children}</label>;
}
