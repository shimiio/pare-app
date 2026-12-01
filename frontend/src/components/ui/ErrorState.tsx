import { CircleAlert, RotateCw } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
}

export default function ErrorState({
  title = "Something went wrong",
  message = "We could not load your data. Check your connection and try again.",
  onRetry,
  isRetrying,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center min-h-100 text-center max-w-sm mx-auto px-4 md:px-0 select-none"
    >
      <div className="w-12 h-12 rounded-2xl bg-fg/2 border border-fg/5 flex items-center justify-center text-danger mb-4 shadow-sm">
        <CircleAlert size={20} strokeWidth={2} aria-hidden="true" />
      </div>

      <h3 className="text-sm font-medium text-fg">
        {title}
      </h3>

      <p className="text-xs text-fg-4 mt-2 mb-6 leading-relaxed">
        {message}
      </p>

      {onRetry && (
        <button
          onClick={onRetry}
          disabled={isRetrying}
          className="flex items-center gap-1 px-3 py-1.5 bg-pear text-ink hover:bg-pear-light shadow-md shadow-pear/10 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RotateCw
            size={12}
            strokeWidth={2}
            className={isRetrying ? "animate-spin" : undefined}
            aria-hidden="true"
          />
          <span>
            {isRetrying ? "Retrying..." : "Try again"}
          </span>
        </button>
      )}
    </div>
  );
}
