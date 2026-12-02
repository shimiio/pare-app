import { Link } from "react-router-dom";
import { cn } from "#lib/utils";
import Brand from "#components/ui/Brand";
import Credits from "#components/ui/Credits";
import { CARD } from "./surfaces";

interface StatusPageProps {
  mark?: React.ReactNode; // a big pixel number or an icon tile above the title
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}

// A page that only says one thing, like a 404 or the result of an email link: the brand
// on top, one card in the middle, the credits below. It scrolls on its own because the
// body does not (see index.html), and these pages sit outside the app layouts.
export default function StatusPage({ mark, title, children, action }: StatusPageProps) {
  return (
    <div className="flex h-dvh flex-col items-center overflow-y-auto px-4 text-fg">
      <Link to="/" aria-label="pare, home" className="mt-10 md:mt-14 rounded-lg">
        <Brand />
      </Link>

      <main className="flex w-full flex-1 items-center justify-center py-10">
        <div
          className={cn(
            CARD,
            "flex w-full max-w-sm flex-col items-center gap-3 px-6 py-8 text-center",
          )}
        >
          {mark}
          <h1 className="text-lg font-semibold text-balance">{title}</h1>
          {children && <p className="text-sm leading-relaxed text-fg-3 text-pretty">{children}</p>}
          {action && <div className="mt-3">{action}</div>}
        </div>
      </main>

      <Credits />
    </div>
  );
}

// The round-cornered tile an icon sits on, in one of three tones
export function MarkTile({
  tone,
  children,
}: {
  tone: "pear" | "muted" | "danger";
  children: React.ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "mb-1 flex h-12 w-12 items-center justify-center rounded-2xl border",
        tone === "pear" && "border-pear/20 bg-pear/10 text-pear",
        tone === "muted" && "border-fg/10 bg-fg/5 text-fg-3",
        tone === "danger" && "border-danger/25 bg-danger/10 text-danger",
      )}
    >
      {children}
    </div>
  );
}
