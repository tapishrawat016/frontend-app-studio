import { Link } from "@tanstack/react-router";

const links = [
  { to: "/", label: "Timer" },
  { to: "/presets", label: "Presets" },
  { to: "/history", label: "History" },
] as const;

export function AppNav() {
  return (
    <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-6">
      <Link to="/" className="flex items-center gap-2 font-display text-2xl font-semibold">
        <span className="inline-block h-4 w-4 rounded-full bg-primary" aria-hidden />
        FocusFlow
      </Link>
      <nav className="flex gap-1 rounded-full bg-secondary p-1 text-sm font-medium">
        {links.map((l) => (
          <Link key={l.to} to={l.to} activeOptions={{ exact: true }}
            className="rounded-full px-4 py-1.5 text-muted-foreground transition-colors hover:text-foreground"
            activeProps={{ className: "bg-card text-foreground shadow-sm" }}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
