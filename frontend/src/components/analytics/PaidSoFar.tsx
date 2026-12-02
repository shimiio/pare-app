import ServiceIcon from "#components/subscriptions/ServiceIcon";
import type { Subscription } from "../../types";
import { formatCurrency } from "../../utils/formatUtils";

export interface PaidRow {
  sub: Subscription;
  payments: number;
  total: number; // in the user's currency
}

interface PaidSoFarProps {
  rows: PaidRow[]; // sorted, most paid first
  currency: string;
}

const LIMIT = 5;

const monthYear = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

// What each subscription has cost since it started, the number that makes "pare it down"
// concrete. An estimate: it counts payments from the start date at today's price.
export default function PaidSoFar({ rows, currency }: PaidSoFarProps) {
  return (
    <ul className="flex flex-col gap-3.5">
      {rows.slice(0, LIMIT).map(({ sub, payments, total }) => (
        <li key={sub.id} className="flex items-center gap-3">
          <ServiceIcon subscription={sub} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-fg-2">{sub.name}</p>
            <p className="text-xs text-fg-4">
              since {monthYear(sub.startDate)} · {payments}{" "}
              {payments === 1 ? "payment" : "payments"}
            </p>
          </div>
          <span className="shrink-0 text-sm font-semibold tabular-nums text-fg">
            {formatCurrency(total, currency)}
          </span>
        </li>
      ))}
    </ul>
  );
}
