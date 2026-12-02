import { OTHER_COLOR, SERIES_COLORS } from "../ui/surfaces";
import { allocateCells } from "../../utils/analyticsUtils";
import { formatCurrency } from "../../utils/formatUtils";

export interface Share {
  name: string;
  monthly: number;
}

interface WhereItGoesProps {
  shares: Share[]; // sorted, biggest first
  currency: string;
}

const CELLS = 100;

// The monthly total as a 10x10 grid of pixel cells, one cell for each percent, colored by
// subscription: the biggest costs take the most cells. After six names the rest share
// one "Other" color, or the colors would stop telling them apart.
export default function WhereItGoes({ shares, currency }: WhereItGoesProps) {
  const named = shares.slice(0, SERIES_COLORS.length);
  const rest = shares.slice(SERIES_COLORS.length);
  const rows = [
    ...named.map((s, i) => ({ ...s, color: SERIES_COLORS[i] })),
    ...(rest.length
      ? [
          {
            name: `${rest.length} more`,
            monthly: rest.reduce((sum, s) => sum + s.monthly, 0),
            color: OTHER_COLOR,
          },
        ]
      : []),
  ];

  const total = rows.reduce((sum, r) => sum + r.monthly, 0);
  const counts = allocateCells(
    rows.map((r) => r.monthly),
    CELLS,
  );
  const cells = rows.flatMap((r, i) => Array<string>(counts[i]).fill(r.color));

  return (
    <div className="flex flex-col sm:flex-row gap-6 sm:items-center">
      <div
        role="img"
        aria-label="Share of the monthly total by subscription"
        className="grid grid-cols-10 gap-[3px] w-full max-w-40 sm:max-w-52 shrink-0 self-center"
      >
        {cells.map((color, i) => (
          <span key={i} className={`aspect-square ${color}`} />
        ))}
      </div>

      <ul className="flex-1 min-w-0 flex flex-col gap-2.5">
        {rows.map((row, i) => (
          <li key={row.name} className="flex items-center gap-2.5 text-sm">
            <span className={`h-2.5 w-2.5 shrink-0 ${row.color}`} />
            <span className="truncate text-fg-2">{row.name}</span>
            <span className="ml-auto shrink-0 tabular-nums text-fg">
              {formatCurrency(row.monthly, currency)}
            </span>
            <span className="w-9 shrink-0 text-right text-xs tabular-nums text-fg-4">
              {total > 0 ? counts[i] : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
