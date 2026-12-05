// Mock backend: simulates network calls, stores data in the browser.
import { DEFAULT_PRESETS, type Preset, type Session } from "./focus-core";

const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));
const KEY = "focusflow:v1";

export interface Saved { presets: Preset[]; sessions: Session[]; dailyGoal: number }

export function loadLocal(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Saved;
  } catch { /* corrupted storage falls back to defaults */ }
  return { presets: DEFAULT_PRESETS, sessions: [], dailyGoal: 8 };
}

export async function syncToServer(data: Saved) {
  await delay();
  localStorage.setItem(KEY, JSON.stringify(data));
  return { ok: true as const, syncedAt: Date.now() };
}
