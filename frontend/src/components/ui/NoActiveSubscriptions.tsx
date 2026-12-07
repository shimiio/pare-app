import { Plus } from "lucide-react";
import PearAnimation from "./PearAnimation";
import Button from "#components/ui/Button";

interface ButtonProps {
  onClick: () => void;
}

export default function NoActiveSubscriptions({ onClick }: ButtonProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-100 text-center max-w-sm mx-auto px-4 md:px-0 select-none">
      <PearAnimation play="once" className="mb-5" />

      <h3 className="text-sm font-medium text-fg">
        No active subscriptions
      </h3>

      <p className="text-xs text-fg-4 mt-2 mb-6 leading-relaxed">
        Track your first service to unlock financial summaries, billing cycle
        analysis, and cost breakdowns.
      </p>

      <Button
        onClick={onClick}
        variant="primary"
        size="sm"
      >
        <Plus size={12} strokeWidth={2} />
        <span>Add subscription</span>
      </Button>
    </div>
  );
}
