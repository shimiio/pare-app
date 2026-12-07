import PearAnimation from "./PearAnimation";

interface LoadingStateProps {
  message?: string;
}

// Fades in after a moment, so a fast load does not flash it
export default function LoadingState({ message = "Loading" }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center min-h-100 text-center select-none animate-lateFadeIn"
    >
      <PearAnimation play="loop" />

      <p className="text-xs text-fg-4 mt-4">
        {message}
      </p>
    </div>
  );
}
