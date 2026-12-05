import { createFileRoute, Link } from "@tanstack/react-router";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { useFocus } from "@/lib/focus-store";
import { fmt, fmtDur, phaseMs, remaining, startOfDay, stats } from "@/lib/focus-core";
import { SessionRow } from "@/components/SessionRow";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "FocusFlow — Pomodoro timer" }, { name: "description", content: "Start a focus session with your favourite Pomodoro preset." }] }),
  component: TimerPage,
});

function TimerPage() {
  const f = useFocus();
  if (!f.ready || !f.timer || !f.activePreset) return <div className="py-32 text-center text-muted-foreground">Loading…</div>;
  const { timer, activePreset: p, now } = f;
  const rem = remaining(timer, now);
  const total = phaseMs(p, timer.phase);
  const progress = 1 - rem / total;
  const isFocus = timer.phase === "focus";
  const today = stats(f.sessions, startOfDay(now));
  const week = stats(f.sessions, startOfDay(now) - 6 * 86400000);
  const R = 140, C = 2 * Math.PI * R;
  const busy = timer.status !== "idle";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="rounded-3xl bg-card p-6 shadow-sm sm:p-10">
        <div className="mb-6 flex flex-wrap gap-2" role="radiogroup" aria-label="Preset">
          {f.presets.map((x) => (
            <button key={x.id} role="radio" aria-checked={x.id === p.id} disabled={busy && x.id !== p.id}
              onClick={() => f.selectPreset(x.id)}
              className={cn("rounded-full border px-4 py-1.5 text-sm transition-colors disabled:opacity-40",
                x.id === p.id ? "border-foreground bg-foreground text-background" : "hover:border-foreground")}>
              {x.name} <span className="opacity-60">{x.focusMin}/{x.breakMin}</span>
            </button>
          ))}
        </div>
        {busy && <p className="-mt-3 mb-4 text-xs text-muted-foreground">Reset the timer to switch presets.</p>}

        <div className="relative mx-auto aspect-square w-full max-w-[340px]">
          <svg viewBox="0 0 320 320" className="h-full w-full -rotate-90">
            <circle cx="160" cy="160" r={R} fill="none" strokeWidth="10" className="stroke-muted" />
            <circle cx="160" cy="160" r={R} fill="none" strokeWidth="10" strokeLinecap="round"
              className={cn("transition-[stroke-dashoffset] duration-300", isFocus ? "stroke-primary" : "stroke-accent")}
              strokeDasharray={C} strokeDashoffset={C * (1 - progress)} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={cn("rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-widest",
              isFocus ? "bg-primary/10 text-primary" : "bg-accent/15 text-accent")}>
              {isFocus ? "Focus" : "Break"}
            </span>
            <span className="mt-3 font-mono text-6xl tabular-nums sm:text-7xl" aria-live="off" role="timer">{fmt(rem)}</span>
            <span className="mt-2 text-sm text-muted-foreground">
              {timer.status === "paused" ? "Paused" : timer.status === "running" ? (isFocus ? "Stay with it" : "Rest your eyes") : `Session ${timer.focusCount + 1}`}
            </span>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-center gap-4">
          <button onClick={() => (busy && !confirm("Reset? This session will be saved as interrupted.") ? null : f.reset())}
            aria-label="Reset" className="grid h-12 w-12 place-items-center rounded-full border hover:bg-secondary">
            <RotateCcw className="h-5 w-5" />
          </button>
          <button onClick={timer.status === "running" ? f.pauseT : f.play}
            aria-label={timer.status === "running" ? "Pause" : timer.status === "paused" ? "Resume" : "Play"}
            className={cn("grid h-20 w-20 place-items-center rounded-full text-primary-foreground shadow-lg transition-transform active:scale-95",
              isFocus ? "bg-primary" : "bg-accent")}>
            {timer.status === "running" ? <Pause className="h-8 w-8" /> : <Play className="ml-1 h-8 w-8" />}
          </button>
          <button onClick={f.skip} aria-label="Skip" className="grid h-12 w-12 place-items-center rounded-full border hover:bg-secondary">
            <SkipForward className="h-5 w-5" />
          </button>
        </div>
      </section>

      <aside className="space-y-4">
        <div className="rounded-3xl bg-foreground p-6 text-background">
          <p className="text-sm opacity-70">Today</p>
          <p className="mt-1 font-display text-4xl">{today.completed} <span className="text-lg opacity-70">/ {f.dailyGoal} sessions</span></p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-background/20">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (today.completed / f.dailyGoal) * 100)}%` }} />
          </div>
          <p className="mt-3 text-sm opacity-70">{fmtDur(today.focusMs)} focused</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Stat label="This week" value={String(week.completed)} sub="sessions" />
          <Stat label="Week focus" value={fmtDur(week.focusMs)} sub="total" />
        </div>
        <div className="rounded-3xl bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg">Recent</h2>
            <Link to="/history" className="text-sm text-primary hover:underline">See all</Link>
          </div>
          {f.sessions.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No sessions yet. Press play to start your first one.</p>
          ) : (
            <ul className="divide-y">{f.sessions.slice(0, 4).map((s) => <SessionRow key={s.id} s={s} />)}</ul>
          )}
        </div>
      </aside>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-3xl bg-card p-5 shadow-sm">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl">{value}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}
