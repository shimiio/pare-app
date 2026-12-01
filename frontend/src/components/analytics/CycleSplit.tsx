import { allocateCells } from "../../utils/analyticsUtils";
import { formatCurrency } from "../../utils/formatUtils";

export interface CycleShare {
  name: string;
  monthly: number;
  color: string;
}

interface CycleSplitProps {
  shares: CycleShare[];
  currency: string;
}

const CELLS = 30;

// The monthly total split by billing cycle, as one strip of pixel cells
export default function CycleSplit({ shares, currency }: CycleSplitProps) {
  const present = shares.filter((s) => s.monthly > 0);
  const total = present.reduce((sum, s) => sum + s.monthly, 0);
  const counts = allocateCells(
    present.map((s) => s.monthly),
    CELLS,
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-0.5" role="img" aria-label="Monthly total by billing cycle">
        {present.flatMap((s, i) =>
          Array.from({ length: counts[i] }, (_, j) => (
            <span key={`${s.name}-${j}`} className={`h-3 flex-1 ${s.color}`} />
          )),
        )}
      </div>

      <ul className="flex flex-col gap-2.5">
        {present.map((s) => (
          <li key={s.name} className="flex items-center gap-2.5 text-sm">
            <span className={`h-2.5 w-2.5 shrink-0 ${s.color}`} />
            <span className="text-fg-2">{s.name}</span>
            <span className="ml-auto tabular-nums text-fg">
              {formatCurrency(s.monthly, currency)}
              <span className="text-fg-4"> /mo</span>
            </span>
            <span className="w-9 text-right text-xs tabular-nums text-fg-4">
              {total > 0 ? Math.round((s.monthly / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
