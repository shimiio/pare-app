import ServiceIcon from "#components/subscriptions/ServiceIcon";
import type { UpcomingPayment } from "../../utils/analyticsUtils";
import { utcDay } from "../../utils/analyticsUtils";
import { formatCurrency } from "../../utils/formatUtils";

interface NextDaysProps {
  payments: UpcomingPayment[];
  days: number;
  currency: string;
  toDefault: (payment: UpcomingPayment) => number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_CELLS = 8; // the tallest day's column
const LIST_LIMIT = 6;

const shortDate = (day: number) =>
  new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

// The coming days as columns of pixel cells, taller on days that cost more, and the
// payments themselves under them. Hovering a column names what is paid that day.
export default function NextDays({ payments, days, currency, toDefault }: NextDaysProps) {
  const today = utcDay();
  const columns = Array.from({ length: days }, (_, i) => {
    const day = today + i * DAY_MS;
    const onDay = payments.filter((p) => p.day === day);
    return { day, onDay, amount: onDay.reduce((sum, p) => sum + toDefault(p), 0) };
  });
  const max = Math.max(...columns.map((c) => c.amount), 0);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="flex items-end gap-0.5 h-[78px]" role="img" aria-label="Payments per day">
          {columns.map(({ day, onDay, amount }) => {
            const cells = amount > 0 ? Math.max(1, Math.round((amount / max) * MAX_CELLS)) : 0;
            const title = onDay.length
              ? `${shortDate(day)}: ${onDay.map((p) => p.sub.name).join(", ")} · ${formatCurrency(amount, currency)}`
              : shortDate(day);

            return (
              <div key={day} title={title} className="flex flex-1 flex-col-reverse gap-0.5 h-full">
                {cells === 0 ? (
                  <span className="h-1 bg-fg/8" />
                ) : (
                  Array.from({ length: cells }, (_, i) => (
                    <span key={i} className={`h-2 ${i === cells - 1 ? "bg-pear-light" : "bg-pear"}`} />
                  ))
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between text-xs text-fg-4 tabular-nums">
          <span>Today</span>
          <span>{shortDate(today + Math.floor(days / 2) * DAY_MS)}</span>
          <span>{shortDate(today + (days - 1) * DAY_MS)}</span>
        </div>
      </div>

      {payments.length > 0 ? (
        <ul className="flex flex-col gap-2.5 border-t border-fg/6 pt-4">
          {payments.slice(0, LIST_LIMIT).map((p) => (
            <li key={`${p.sub.id}-${p.day}`} className="flex items-center gap-3 text-sm">
              <span className="w-12 shrink-0 text-xs tabular-nums text-fg-4">{shortDate(p.day)}</span>
              <ServiceIcon subscription={p.sub} />
              <span className="truncate text-fg-2">{p.sub.name}</span>
              <span className="ml-auto shrink-0 tabular-nums text-fg">
                {formatCurrency(p.sub.price, p.sub.currency)}
              </span>
            </li>
          ))}
          {payments.length > LIST_LIMIT && (
            <li className="text-xs text-fg-4">and {payments.length - LIST_LIMIT} more</li>
          )}
        </ul>
      ) : (
        <p className="border-t border-fg/6 pt-4 text-sm text-fg-4">Nothing to pay in these days.</p>
      )}
    </div>
  );
}
