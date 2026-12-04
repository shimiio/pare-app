import { useState } from "react";
import CreateSubscriptionModal from "../components/subscriptions/CreateSubscriptionModal";
import { useSubscriptions } from "../hooks/useSubscriptions";
import { useCurrencyConverter } from "../hooks/useCurrencyConverter";
import { BILLING_CYCLE_NAMES, BillingCycle, Status } from "../types";
import { getMonthlyAmount, getMonthlyExpenses } from "../utils/subscriptionUtils";
import { countPaymentsSince, getUpcomingPayments } from "../utils/analyticsUtils";
import { formatCurrency } from "../utils/formatUtils";
import NoActiveSubscriptions from "#components/ui/NoActiveSubscriptions";
import LoadingState from "#components/ui/LoadingState";
import ErrorState from "#components/ui/ErrorState";
import WhereItGoes from "#components/analytics/WhereItGoes";
import NextDays from "#components/analytics/NextDays";
import PaidSoFar from "#components/analytics/PaidSoFar";
import CycleSplit from "#components/analytics/CycleSplit";
import { CARD } from "../components/ui/surfaces";
import { pageWidth } from "../components/layouts/navItems";

const WINDOW_DAYS = 30;

const CYCLE_COLORS = {
  [BillingCycle.Monthly]: "bg-pear",
  [BillingCycle.Yearly]: "bg-peel-shade",
  [BillingCycle.Weekly]: "bg-pear-dark",
  [BillingCycle.EveryTwentyEightDays]: "bg-stem",
};

const monthYear = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

function Section({
  title,
  note,
  className = "",
  children,
}: {
  title: string;
  note?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={className}>
      <div className="flex items-baseline justify-between gap-3 mb-3 px-1">
        <h2 className="text-sm font-medium text-fg-3">{title}</h2>
        {note && <span className="text-xs text-fg-4">{note}</span>}
      </div>
      <div className={`${CARD} p-5`}>{children}</div>
    </section>
  );
}

// On phones a compact row (label left, number right), from sm up a tile with a big number
function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className={`${CARD} p-4 sm:p-5 flex items-center justify-between gap-3 sm:flex-col sm:items-start sm:justify-start sm:gap-0`}>
      <div className="sm:contents">
        <p className="text-sm text-fg-3">{label}</p>
        <p className="mt-0.5 sm:mt-1 text-xs text-fg-4 sm:order-last">{note}</p>
      </div>
      <p className="sm:mt-1 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-fg">
        {value}
      </p>
    </div>
  );
}

export default function Analytics() {
  const { data, isLoading, isError, refetch, isFetching } = useSubscriptions();
  const { currency, toDefaultCurrency } = useCurrencyConverter();
  const [modal, setModal] = useState<"create" | null>(null);

  if (isLoading) return <LoadingState message="Loading subscriptions" />;
  if (isError)
    return <ErrorState onRetry={() => refetch()} isRetrying={isFetching} />;
  if (!data) return null;

  const active = data.filter((sub) => sub.status === Status.Active);

  if (!active.length) {
    return (
      <>
        <NoActiveSubscriptions onClick={() => setModal("create")} />
        {modal === "create" && <CreateSubscriptionModal onClose={() => setModal(null)} />}
      </>
    );
  }

  const inDefault = (price: number | undefined, from: string) => toDefaultCurrency(price ?? 0, from);

  const monthlyTotal = getMonthlyExpenses(active, toDefaultCurrency);

  // Where the monthly total goes, biggest first
  const shares = active
    .map((sub) => ({ name: sub.name, monthly: getMonthlyAmount(sub, toDefaultCurrency) }))
    .sort((a, b) => b.monthly - a.monthly);

  // Every payment in the coming days, repeats of weekly and monthly ones included
  const upcoming = getUpcomingPayments(active, WINDOW_DAYS);
  const upcomingTotal = upcoming.reduce((sum, p) => sum + inDefault(p.sub.price, p.sub.currency), 0);

  // What each one has cost since it started. Active ones only: for a paused or cancelled
  // subscription the app does not know when the payments stopped, so it would count on to
  // today and overstate it.
  const paid = active
    .map((sub) => {
      const payments = countPaymentsSince(sub);
      return { sub, payments, total: payments * inDefault(sub.price, sub.currency) };
    })
    .filter((row) => row.payments > 0)
    .sort((a, b) => b.total - a.total);
  const paidTotal = paid.reduce((sum, row) => sum + row.total, 0);
  const firstStart = paid
    .map((row) => row.sub.startDate)
    .sort()
    .at(0);

  const cycles = Object.values(BillingCycle).map((cycle) => ({
    name: BILLING_CYCLE_NAMES[cycle],
    color: CYCLE_COLORS[cycle],
    monthly: active
      .filter((sub) => sub.billingCycle === cycle)
      .reduce((sum, sub) => sum + getMonthlyAmount(sub, toDefaultCurrency), 0),
  }));

  return (
    <div className={`${pageWidth("/analytics")} mx-auto px-4 py-6 md:py-8 flex flex-col gap-6 md:gap-8`}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {/* Not the monthly total: only the payments still ahead, from today. What was paid
            earlier this month is not in it, and a yearly one counts only in its month. */}
        <Stat
          label="Still to pay, 30 days"
          value={formatCurrency(upcomingTotal, currency)}
          note={`${upcoming.length} ${upcoming.length === 1 ? "payment" : "payments"} from today on`}
        />
        <Stat
          label="Paid so far"
          value={formatCurrency(paidTotal, currency)}
          note={firstStart ? `about, since ${monthYear(firstStart)}` : "nothing yet"}
        />
        <Stat
          label="Per service"
          value={formatCurrency(monthlyTotal / active.length, currency)}
          note="a month on average"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8">
        <Section title="Where it goes" note="Share of the monthly total" className="lg:col-span-3">
          <WhereItGoes shares={shares} currency={currency} />
        </Section>

        <Section title="By billing cycle" note="Converted to a month" className="lg:col-span-2">
          <CycleSplit shares={cycles} currency={currency} />
        </Section>

        <Section title="Next 30 days" note="Payments from today on, not ones already made" className="lg:col-span-3">
          <NextDays
            payments={upcoming}
            days={WINDOW_DAYS}
            currency={currency}
            toDefault={(p) => inDefault(p.sub.price, p.sub.currency)}
          />
        </Section>

        <Section title="Paid so far" note="At today's prices" className="lg:col-span-2">
          <PaidSoFar rows={paid} currency={currency} />
        </Section>
      </div>
    </div>
  );
}
