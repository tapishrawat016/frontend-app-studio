// Pure Pomodoro logic: no browser APIs, so it is testable and SSR-safe.
export type Phase = "focus" | "break";
export type Outcome = "completed" | "interrupted" | "skipped";

export interface Preset {
  id: string;
  name: string;
  focusMin: number;
  breakMin: number;
  autoStartBreak: boolean;
  autoStartFocus: boolean;
  isDefault: boolean;
}

export interface Session {
  id: string;
  presetId: string;
  presetName: string;
  phase: Phase;
  startedAt: number;
  endedAt: number;
  configuredMs: number;
  elapsedMs: number;
  outcome: Outcome;
}

export interface TimerState {
  presetId: string;
  phase: Phase;
  status: "idle" | "running" | "paused";
  remainingMs: number;
  endsAt: number | null;
  sessionId: string | null;
  sessionStart: number | null;
  accumulatedMs: number;
  runStartedAt: number | null;
  focusCount: number;
}

export const MAX_MIN = 180;

export const DEFAULT_PRESETS: Preset[] = [
  { id: "classic", name: "Classic", focusMin: 25, breakMin: 5, autoStartBreak: false, autoStartFocus: false, isDefault: true },
  { id: "extended", name: "Extended", focusMin: 30, breakMin: 10, autoStartBreak: false, autoStartFocus: false, isDefault: false },
  { id: "deep", name: "Deep Work", focusMin: 50, breakMin: 10, autoStartBreak: false, autoStartFocus: false, isDefault: false },
];

export const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export function phaseMs(p: Preset, phase: Phase) {
  return (phase === "focus" ? p.focusMin : p.breakMin) * 60_000;
}

export function validMinutes(n: number) {
  return Number.isInteger(n) && n >= 1 && n <= MAX_MIN;
}

export function idleTimer(p: Preset, phase: Phase = "focus", focusCount = 0): TimerState {
  return {
    presetId: p.id, phase, status: "idle", remainingMs: phaseMs(p, phase), endsAt: null,
    sessionId: null, sessionStart: null, accumulatedMs: 0, runStartedAt: null, focusCount,
  };
}

export function remaining(t: TimerState, now: number) {
  return t.status === "running" && t.endsAt != null ? Math.max(0, t.endsAt - now) : t.remainingMs;
}

export function elapsed(t: TimerState, now: number) {
  return t.accumulatedMs + (t.status === "running" && t.runStartedAt != null ? now - t.runStartedAt : 0);
}

export function start(t: TimerState, now: number): TimerState {
  if (t.status === "running") return t;
  return {
    ...t, status: "running", endsAt: now + t.remainingMs, runStartedAt: now,
    sessionId: t.sessionId ?? uid(), sessionStart: t.sessionStart ?? now,
  };
}

export function pause(t: TimerState, now: number): TimerState {
  if (t.status !== "running") return t;
  return { ...t, status: "paused", remainingMs: remaining(t, now), endsAt: null, accumulatedMs: elapsed(t, now), runStartedAt: null };
}

function record(t: TimerState, p: Preset, now: number, outcome: Outcome): Session | null {
  if (!t.sessionId || t.sessionStart == null) return null;
  return {
    id: t.sessionId, presetId: p.id, presetName: p.name, phase: t.phase, startedAt: t.sessionStart,
    endedAt: now, configuredMs: phaseMs(p, t.phase), elapsedMs: Math.min(elapsed(t, now), phaseMs(p, t.phase)), outcome,
  };
}

/** Ends the current phase. "completed" only when the countdown reached zero. */
export function finishPhase(t: TimerState, p: Preset, now: number, outcome: "completed" | "skipped") {
  const session = record(t, p, now, outcome);
  const next: Phase = t.phase === "focus" ? "break" : "focus";
  const focusCount = t.focusCount + (t.phase === "focus" && outcome === "completed" ? 1 : 0);
  let nt = idleTimer(p, next, focusCount);
  const auto = next === "break" ? p.autoStartBreak : p.autoStartFocus;
  if (auto) nt = start(nt, now);
  return { timer: nt, session };
}

/** Reset: a started session is saved as interrupted unless discarded. */
export function reset(t: TimerState, p: Preset, now: number, discard = false) {
  const session = discard ? null : record(t, p, now, "interrupted");
  return { timer: idleTimer(p, t.phase, t.focusCount), session };
}

export function startOfDay(d: number) {
  const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime();
}

export function stats(sessions: Session[], from: number) {
  const s = sessions.filter((x) => x.phase === "focus" && x.startedAt >= from);
  const done = s.filter((x) => x.outcome === "completed");
  return { completed: done.length, focusMs: s.reduce((a, x) => a + x.elapsedMs, 0) };
}

export function fmt(ms: number) {
  const total = Math.ceil(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function fmtDur(ms: number) {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}
