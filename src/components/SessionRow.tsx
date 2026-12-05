import { fmtDur, type Session } from "@/lib/focus-core";
import { cn } from "@/lib/utils";

const outcomeStyle = {
  completed: "bg-accent/15 text-accent",
  interrupted: "bg-destructive/10 text-destructive",
  skipped: "bg-muted text-muted-foreground",
};

export function SessionRow({ s }: { s: Session }) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3">
      <span className={cn("h-2.5 w-2.5 rounded-full", s.phase === "focus" ? "bg-primary" : "bg-accent")} aria-hidden />
      <div className="min-w-0">
        <p className="truncate font-medium">
          {s.phase === "focus" ? "Focus" : "Break"} · {s.presetName}
        </p>
        <p className="text-xs text-muted-foreground">
          {new Date(s.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {fmtDur(s.elapsedMs)} of {fmtDur(s.configuredMs)}
        </p>
      </div>
      <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium capitalize", outcomeStyle[s.outcome])}>{s.outcome}</span>
    </li>
  );
}
