import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useSubscriptions } from "../hooks/useSubscriptions";
import { useCurrencyConverter } from "../hooks/useCurrencyConverter";
import { BILLING_CYCLE_NAMES, Status, type Subscription } from "../types";
import {
  describeDue,
  dueUrgencyDays,
  getDaysUtil,
  getUrgencyTextColor,
} from "../utils/dateUtils";
import { formatCurrency } from "../utils/formatUtils";
import {
  getBillingCycleSpan,
  getMonthlyAmount,
  getMonthlyExpenses,
  getYearlyExpenses,
} from "../utils/subscriptionUtils";
import CreateSubscriptionModal from "../components/subscriptions/CreateSubscriptionModal";
import EditSubscriptionModal from "#components/subscriptions/EditSubscriptionModal";
import ServiceIcon from "#components/subscriptions/ServiceIcon";
import SubscriptionCard from "#components/subscriptions/SubscriptionCard";
import NoActiveSubscriptions from "#components/ui/NoActiveSubscriptions";
import LoadingState from "#components/ui/LoadingState";
import ErrorState from "#components/ui/ErrorState";
import { CARD } from "../components/ui/surfaces";
import PeelBar from "#components/ui/PeelBar";
import { pageWidth } from "../components/layouts/navItems";

const LATER_COUNT = 5;
const BIGGEST_COUNT = 3;


// "2 Dec"; the cycle dates are calendar days stored at UTC midnight
const shortDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export default function Dashboard() {
  const { data, isLoading, isError, refetch, isFetching } = useSubscriptions();
  const { currency, toDefaultCurrency } = useCurrencyConverter();
  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [selectedSubscription, setSelectedSubscription] =
    useState<Subscription | null>(null);

  if (isLoading) return <LoadingState message="Loading subscriptions" />;
  if (isError)
    return <ErrorState onRetry={() => refetch()} isRetrying={isFetching} />;
  if (!data) return null;

  const active = data
    .filter((sub) => sub.status === Status.Active)
    .sort(
      (a, b) =>
        new Date(a.nextBillingDate).getTime() - new Date(b.nextBillingDate).getTime(),
    );

  const openEdit = (sub: Subscription) => {
    setSelectedSubscription(sub);
    setModal("edit");
  };

  const modals = (
    <>
      {modal === "create" && <CreateSubscriptionModal onClose={() => setModal(null)} />}
      {modal === "edit" && (
        <EditSubscriptionModal
          subscription={selectedSubscription}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );

  if (!active.length) {
    return (
      <>
        <NoActiveSubscriptions onClick={() => setModal("create")} />
        {modals}
      </>
    );
  }

  const monthlyTotal = getMonthlyExpenses(active, toDefaultCurrency);
  const yearlyTotal = getYearlyExpenses(active, toDefaultCurrency);

  // The first payment has its own card; the list carries on from the one after it
  const [next, ...later] = active;
  const nextDays = getDaysUtil(next.nextBillingDate);
  const nextFlex = next.dateFlexDays ?? 0;
  const nextCycle = getBillingCycleSpan(next);

  // The subscriptions that cost the most per month, with their share of the monthly total
  const biggest = active
    .map((sub) => ({ sub, monthly: getMonthlyAmount(sub, toDefaultCurrency) }))
    .sort((a, b) => b.monthly - a.monthly)
    .slice(0, BIGGEST_COUNT);

  return (
    <>
      <div className={`${pageWidth("/dashboard")} mx-auto px-4 py-6 md:py-8 flex flex-col gap-6 md:gap-8`}>
        <section className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {/* What it all costs */}
          <div className={`${CARD} md:col-span-3 p-5 md:p-6 flex flex-col justify-between gap-6`}>
            <div>
              <p className="text-sm text-fg-3">You spend</p>
              <p className="mt-1 flex items-baseline gap-2 flex-wrap">
                <span className="text-5xl 2xl:text-6xl font-bold tabular-nums tracking-tight text-fg">
                  {formatCurrency(monthlyTotal, currency)}
                </span>
                <span className="text-fg-4">a month</span>
              </p>
            </div>

            <dl className="grid grid-cols-3 gap-4 border-t border-fg/6 pt-4">
              <div>
                <dt className="text-xs text-fg-4">A year</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-fg-2">
                  {formatCurrency(yearlyTotal, currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-fg-4">A day</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-fg-2">
                  {formatCurrency(monthlyTotal / 30, currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-fg-4">Active</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-fg-2">
                  {active.length}
                </dd>
              </div>
            </dl>
          </div>

          {/* The next payment, with its cycle as a big peel */}
          <button
            onClick={() => openEdit(next)}
            className={`${CARD} md:col-span-2 p-5 md:p-6 flex flex-col justify-between gap-5 text-left hover:bg-surface/65 transition-colors duration-200 cursor-pointer`}
          >
            <div>
              <p className="text-sm text-fg-3">Next payment</p>
              <p
                className={`mt-1 text-3xl 2xl:text-4xl font-bold tracking-tight first-letter:uppercase ${getUrgencyTextColor(dueUrgencyDays(nextDays, nextFlex))}`}
              >
                {describeDue(nextDays, nextFlex)}
              </p>
              <div className="mt-3 flex items-center gap-2.5 min-w-0">
                <ServiceIcon subscription={next} />
                <span className="truncate text-fg">{next.name}</span>
                <span className="ml-auto shrink-0 font-semibold tabular-nums text-fg">
                  {formatCurrency(next.price, next.currency)}
                </span>
              </div>
            </div>

            <div>
              <PeelBar progress={nextCycle.progress} size="lg" />
              <div className="mt-1.5 flex justify-between text-xs text-fg-4 tabular-nums">
                <span>{shortDate(nextCycle.start)}</span>
                <span>{BILLING_CYCLE_NAMES[next.billingCycle]}</span>
                <span>{shortDate(nextCycle.end)}</span>
              </div>
            </div>
          </button>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {later.length > 0 && (
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-sm font-medium text-fg-3">After the next payment</h2>
                <Link
                  to="/subscriptions"
                  className="flex items-center gap-0.5 py-2 -my-2 text-sm text-fg-4 hover:text-fg-2 active:text-fg-2 transition duration-200"
                >
                  See all
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              <div className={`${CARD} overflow-hidden divide-y divide-fg/5`}>
                {later.slice(0, LATER_COUNT).map((sub) => (
                  <SubscriptionCard key={sub.id} subscription={sub} onClick={() => openEdit(sub)} />
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="text-sm font-medium text-fg-3 mb-3 px-1">Biggest costs</h2>

            <ol className={`${CARD} p-4 md:p-5 flex flex-col gap-4`}>
              {biggest.map(({ sub, monthly }) => {
                const share = monthlyTotal > 0 ? monthly / monthlyTotal : 0;

                return (
                  <li key={sub.id}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate text-fg-2">{sub.name}</span>
                      <span className="shrink-0 tabular-nums text-fg">
                        {formatCurrency(monthly, currency)}
                        <span className="text-fg-4"> /mo</span>
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1.5 flex-1 bg-fg/6">
                        <div className="h-full bg-pear" style={{ width: `${share * 100}%` }} />
                      </div>
                      <span className="w-9 text-right text-xs tabular-nums text-fg-4">
                        {Math.round(share * 100)}%
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      </div>
      {modals}
    </>
  );
}
