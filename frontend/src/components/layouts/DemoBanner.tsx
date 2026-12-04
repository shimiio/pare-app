import { useLocation } from "react-router-dom";
import { FlaskConical } from "lucide-react";
import { cn } from "#lib/utils";
import Button from "#components/ui/Button";
import { useUser } from "../../hooks/useUser";
import { timeLeft, useLogout } from "../../hooks/useDemo";
import { pageWidth } from "./navItems";

// Says on every page that this is a demo, so nobody takes the sample data for their own,
// and gives a way out. Nothing for a real account.
export default function DemoBanner() {
  const { pathname } = useLocation();
  const { data: user } = useUser();
  const logoutMutation = useLogout();

  if (!user?.isDemo || !user.demoExpiresAtUtc) return null;

  return (
    <div className={cn(pageWidth(pathname), "mx-auto w-full px-4 pt-4 md:pt-1")}>
      <div className="flex items-center gap-3 rounded-2xl border border-amber/25 bg-amber/8 px-4 py-3 backdrop-blur-sm">
        <FlaskConical size={16} className="shrink-0 text-amber" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-sm text-fg-3">
          <span className="font-medium text-fg">Demo with sample data.</span>{" "}
          Change anything you like: it is deleted in {timeLeft(user.demoExpiresAtUtc)}.
        </p>
        <Button
          size="sm"
          className="shrink-0"
          disabled={logoutMutation.isPending}
          onClick={() => logoutMutation.mutate()}
        >
          Exit demo
        </Button>
      </div>
    </div>
  );
}
