import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  finishPhase, idleTimer, pause, remaining, reset as resetT, start, uid,
  type Preset, type Session, type TimerState,
} from "./focus-core";
import { loadLocal, syncToServer, type Saved } from "./mock-api";

interface Ctx {
  ready: boolean;
  now: number;
  presets: Preset[];
  sessions: Session[];
  dailyGoal: number;
  timer: TimerState | null;
  activePreset: Preset | null;
  play: () => void;
  pauseT: () => void;
  reset: (discard?: boolean) => void;
  skip: () => void;
  selectPreset: (id: string) => void;
  savePreset: (p: Omit<Preset, "id" | "isDefault"> & { id?: string }) => void;
  deletePreset: (id: string) => boolean;
  setDefault: (id: string) => void;
  setGoal: (n: number) => void;
  clearHistory: () => void;
}

const FocusCtx = createContext<Ctx | null>(null);
const TKEY = "focusflow:timer";

export function FocusProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Saved | null>(null);
  const [timer, setTimer] = useState<TimerState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const chime = useRef<() => void>(() => {});

  useEffect(() => {
    const d = loadLocal();
    setData(d);
    const p = d.presets.find((x) => x.isDefault) ?? d.presets[0];
    let t: TimerState | null = null;
    try { t = JSON.parse(localStorage.getItem(TKEY) ?? "null"); } catch { t = null; }
    setTimer(t && d.presets.some((x) => x.id === t!.presetId) ? t : p ? idleTimer(p) : null);
    chime.current = () => {
      try {
        const ac = new AudioContext(); const o = ac.createOscillator(); const g = ac.createGain();
        o.frequency.value = 660; o.connect(g); g.connect(ac.destination);
        g.gain.setValueAtTime(0.2, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 1.2);
        o.start(); o.stop(ac.currentTime + 1.2);
      } catch { /* audio unavailable */ }
    };
  }, []);

  useEffect(() => { if (data) void syncToServer(data); }, [data]);
  useEffect(() => { if (timer) localStorage.setItem(TKEY, JSON.stringify(timer)); }, [timer]);

  const addSession = useCallback((s: Session | null) => {
    if (!s) return;
    setData((d) => d && !d.sessions.some((x) => x.id === s.id) ? { ...d, sessions: [s, ...d.sessions] } : d);
  }, []);

  const preset = data && timer ? data.presets.find((p) => p.id === timer.presetId) ?? null : null;

  // Tick + completion; uses timestamps so background tabs don't drift.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (timer?.status === "running" && preset && remaining(timer, now) <= 0) {
      const r = finishPhase(timer, preset, timer.endsAt ?? now, "completed");
      addSession(r.session); setTimer(r.timer); chime.current();
    }
  }, [now, timer, preset, addSession]);

  useEffect(() => {
    document.title = timer && timer.status !== "idle"
      ? `${new Date(remaining(timer, now)).toISOString().slice(14, 19)} · ${timer.phase === "focus" ? "Focus" : "Break"}`
      : "FocusFlow — Pomodoro timer";
  }, [timer, now]);

  const value: Ctx = {
    ready: !!data && !!timer, now,
    presets: data?.presets ?? [], sessions: data?.sessions ?? [], dailyGoal: data?.dailyGoal ?? 8,
    timer, activePreset: preset,
    play: () => setTimer((t) => t && start(t, Date.now())),
    pauseT: () => setTimer((t) => t && pause(t, Date.now())),
    reset: (discard) => { if (timer && preset) { const r = resetT(timer, preset, Date.now(), discard); addSession(r.session); setTimer(r.timer); } },
    skip: () => { if (timer && preset) { const r = finishPhase(timer, preset, Date.now(), "skipped"); addSession(r.session); setTimer(r.timer); } },
    selectPreset: (id) => {
      const p = data?.presets.find((x) => x.id === id);
      if (p && timer?.status === "idle") setTimer(idleTimer(p, "focus", 0));
    },
    savePreset: (input) => setData((d) => {
      if (!d) return d;
      if (input.id) {
        const presets = d.presets.map((p) => (p.id === input.id ? { ...p, ...input, id: p.id } : p));
        const np = presets.find((p) => p.id === input.id)!;
        if (timer?.presetId === np.id && timer.status === "idle") setTimer(idleTimer(np, timer.phase, timer.focusCount));
        return { ...d, presets };
      }
      return { ...d, presets: [...d.presets, { ...input, id: uid(), isDefault: false }] };
    }),
    deletePreset: (id) => {
      if (!data || data.presets.length <= 1) return false;
      if (timer?.presetId === id && timer.status !== "idle") return false;
      const rest = data.presets.filter((p) => p.id !== id);
      if (!rest.some((p) => p.isDefault)) rest[0] = { ...rest[0]!, isDefault: true };
      setData({ ...data, presets: rest });
      if (timer?.presetId === id) setTimer(idleTimer(rest.find((p) => p.isDefault)!));
      return true;
    },
    setDefault: (id) => setData((d) => d && { ...d, presets: d.presets.map((p) => ({ ...p, isDefault: p.id === id })) }),
    setGoal: (n) => setData((d) => d && { ...d, dailyGoal: n }),
    clearHistory: () => setData((d) => d && { ...d, sessions: [] }),
  };

  return <FocusCtx.Provider value={value}>{children}</FocusCtx.Provider>;
}

export function useFocus() {
  const c = useContext(FocusCtx);
  if (!c) throw new Error("useFocus outside FocusProvider");
  return c;
}
