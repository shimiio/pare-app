interface PeelBarProps {
  // Share of the billing cycle already behind, 0..1
  progress: number;
  size?: "sm" | "lg";
  className?: string;
}

const CELLS = { sm: 16, lg: 24 };

// How far the current billing cycle has gone, drawn as a pear being peeled: square cells,
// faded flesh where the peel is already off (days behind), green skin for the days still
// ahead, and the fresh cut edge lifting where the two meet. The bright part is what is left,
// so a payment that is close shows only a little green. Full cells only, like the pixel art.
export default function PeelBar({ progress, size = "sm", className = "" }: PeelBarProps) {
  const cells = CELLS[size];
  const peeled = Math.round(progress * cells);
  const large = size === "lg";

  return (
    <div
      role="progressbar"
      aria-label="Billing cycle passed"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      className={`flex items-start ${large ? "h-4 gap-[3px]" : "h-2 gap-0.5"} ${className}`}
    >
      {Array.from({ length: cells }, (_, i) => {
        const isEdge = i === peeled && peeled > 0;
        const color =
          i < peeled ? "bg-peel/20" : isEdge ? "bg-peel" : "bg-pear";

        return (
          <span
            key={i}
            className={`flex-1 ${color} ${large ? "h-3" : "h-1.5"} ${isEdge ? (large ? "translate-y-1" : "translate-y-0.5") : ""}`}
          />
        );
      })}
    </div>
  );
}
