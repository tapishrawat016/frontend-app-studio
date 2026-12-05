import { describe, expect, it } from "vitest";
import { DEFAULT_PRESETS, finishPhase, idleTimer, pause, reset, start, stats } from "@/lib/focus-core";

const p = DEFAULT_PRESETS[0]!;

describe("pomodoro rules", () => {
  it("counts a focus session as completed only at zero", () => {
    const t = start(idleTimer(p), 0);
    const r = finishPhase(t, p, 25 * 60_000, "completed");
    expect(r.session?.outcome).toBe("completed");
    expect(r.timer.phase).toBe("break");
    expect(r.timer.status).toBe("idle");
    expect(stats([r.session!], 0).completed).toBe(1);
  });
  it("records a reset running session as interrupted", () => {
    const r = reset(start(idleTimer(p), 0), p, 60_000);
    expect(r.session?.outcome).toBe("interrupted");
    expect(stats([r.session!], 0).completed).toBe(0);
  });
  it("does not count paused time as focus time", () => {
    let t = start(idleTimer(p), 0);
    t = pause(t, 60_000);
    t = start(t, 10 * 60_000);
    const r = reset(t, p, 11 * 60_000);
    expect(r.session?.elapsedMs).toBe(2 * 60_000);
  });
  it("skipped focus is not completed", () => {
    const r = finishPhase(start(idleTimer(p), 0), p, 1000, "skipped");
    expect(r.session?.outcome).toBe("skipped");
    expect(r.timer.focusCount).toBe(0);
  });
});
