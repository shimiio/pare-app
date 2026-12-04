import { useState } from "react";
import { Plus } from "lucide-react";
import { useSubscriptions } from "../hooks/useSubscriptions";
import SubscriptionCard from "../components/subscriptions/SubscriptionCard";
import CreateSubscriptionModal from "../components/subscriptions/CreateSubscriptionModal";
import EditSubscriptionModal from "../components/subscriptions/EditSubscriptionModal";
import { Status, type StatusValue, type Subscription } from "../types";
import { getMonthlyExpenses } from "../utils/subscriptionUtils";
import { useCurrencyConverter } from "#hooks/useCurrencyConverter";
import { formatCurrency } from "../utils/formatUtils";
import NoActiveSubscriptions from "#components/ui/NoActiveSubscriptions";
import LoadingState from "#components/ui/LoadingState";
import ErrorState from "#components/ui/ErrorState";
import { CARD, GLASS } from "../components/ui/surfaces";
import Button from "#components/ui/Button";
import { pageWidth } from "../components/layouts/navItems";

const LIST = `${CARD} overflow-hidden divide-y divide-fg/5`;

const TABS: { status: StatusValue; label: string; note: string }[] = [
  { status: Status.Active, label: "Active", note: "" },
  { status: Status.Paused, label: "Paused", note: "Not charged while paused." },
  { status: Status.Cancelled, label: "Cancelled", note: "Kept for your history." },
];

interface MonthGroup {
  key: string; // "2026-12"
  title: string; // "December", or "March 2027" outside the current year
  subs: Subscription[];
}

// Active subscriptions by the month of their next payment, soonest first
const groupByMonth = (subs: Subscription[]): MonthGroup[] => {
  const thisYear = new Date().getFullYear();
  const groups = new Map<string, MonthGroup>();

  for (const sub of subs) {
    const key = sub.nextBillingDate.slice(0, 7);
    if (!groups.has(key)) {
      const date = new Date(`${key}-01T00:00:00Z`);
      const title = date.toLocaleDateString("en-GB", {
        month: "long",
        year: date.getUTCFullYear() === thisYear ? undefined : "numeric",
        timeZone: "UTC",
      });
      groups.set(key, { key, title, subs: [] });
    }
    groups.get(key)!.subs.push(sub);
  }
  return [...groups.values()];
};

export default function Subscriptions() {
  const { data, isLoading, isError, refetch, isFetching } = useSubscriptions();
  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [selectedSubscription, setSelectedSubscription] =
    useState<Subscription | null>(null);
  const [chosenTab, setTab] = useState<StatusValue>(Status.Active);
  const { currency, toDefaultCurrency } = useCurrencyConverter();

  if (isLoading) return <LoadingState message="Loading subscriptions" />;
  if (isError)
    return <ErrorState onRetry={() => refetch()} isRetrying={isFetching} />;
  if (!data) return null;

  const byStatus = (status: StatusValue) =>
    data
      .filter((sub) => sub.status === status)
      .sort(
        (a, b) =>
          new Date(a.nextBillingDate).getTime() - new Date(b.nextBillingDate).getTime(),
      );

  const active = byStatus(Status.Active);
  // Paused and Cancelled appear only when they have something in them. If the open tab
  // empties (its last subscription was reactivated), fall back to Active.
  const tabs = TABS.filter((t) => t.status === Status.Active || byStatus(t.status).length > 0);
  const tab = tabs.some((t) => t.status === chosenTab) ? chosenTab : Status.Active;
  const shown = byStatus(tab);
  const note = TABS.find((t) => t.status === tab)?.note;

  const openEdit = (sub: Subscription) => {
    setSelectedSubscription(sub);
    setModal("edit");
  };

  // What the payments listed in a month add up to, in the user's currency
  const monthSum = (subs: Subscription[]) =>
    subs.reduce((sum, sub) => sum + toDefaultCurrency(sub.price ?? 0, sub.currency), 0);

  return (
    <>
      {data.length === 0 ? (
        <NoActiveSubscriptions onClick={() => setModal("create")} />
      ) : (
        <div className={`${pageWidth("/subscriptions")} mx-auto px-4 py-6 md:py-8 flex flex-col gap-6`}>
          <div className="flex items-center justify-between gap-3">
            {tabs.length === 1 ? (
              // Only active ones: a single tab would look clickable and do nothing, so it is
              // plain text until a paused or cancelled subscription gives something to switch to
              <h2 className="px-1 text-sm text-fg">
                {tabs[0].label}
                <span className="ml-1.5 text-xs tabular-nums text-fg-4">{active.length}</span>
              </h2>
            ) : (
              <div
                role="tablist"
                aria-label="Subscription status"
                className={`${GLASS} inline-flex min-w-0 p-1 gap-1 rounded-xl`}
              >
                {tabs.map((t) => {
                  const selected = t.status === tab;
                  return (
                    <button
                      key={t.status}
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setTab(t.status)}
                      className={`px-3 py-1.5 rounded-lg text-sm transition-colors duration-150 cursor-pointer ${selected ? "bg-fg/8 text-fg" : "text-fg-3 hover:text-fg"}`}
                    >
                      {t.label}
                      <span className="ml-1.5 text-xs tabular-nums text-fg-4">
                        {byStatus(t.status).length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <Button onClick={() => setModal("create")} variant="primary" size="sm">
              <Plus size={12} strokeWidth={2} />
              <span>
                Add<span className="hidden md:inline"> subscription</span>
              </span>
            </Button>
          </div>

          <p className="px-1 -mt-2 text-sm text-fg-4">
            {tab === Status.Active ? (
              <>
                <span className="text-fg-2 font-medium tabular-nums">
                  {formatCurrency(getMonthlyExpenses(active, toDefaultCurrency), currency)}
                </span>{" "}
                a month for {active.length} active{" "}
                {active.length === 1 ? "subscription" : "subscriptions"}
              </>
            ) : (
              note
            )}
          </p>

          {tab === Status.Active ? (
            active.length > 0 ? (
              groupByMonth(active).map((group) => (
                <section key={group.key}>
                  <div className="flex items-baseline justify-between mb-2.5 px-1">
                    <h2 className="text-sm font-medium text-fg-2">{group.title}</h2>
                    <span className="text-xs text-fg-4 tabular-nums">
                      {group.subs.length} {group.subs.length === 1 ? "payment" : "payments"} ·{" "}
                      {formatCurrency(monthSum(group.subs), currency)}
                    </span>
                  </div>
                  <div className={LIST}>
                    {group.subs.map((sub) => (
                      <SubscriptionCard key={sub.id} subscription={sub} onClick={() => openEdit(sub)} />
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <div className="w-full bg-surface/30 border border-fg/8 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center">
                <p className="text-sm font-medium text-fg-3">No active services right now</p>
                <p className="text-xs text-fg-4 mt-1 max-w-xs">
                  All your tracked subscriptions are currently paused or cancelled.
                </p>
                <button
                  onClick={() => setModal("create")}
                  className="font-semibold text-pear hover:text-pear-light transition-colors mt-3 text-xs 2xl:text-sm cursor-pointer"
                >
                  + Track new service
                </button>
              </div>
            )
          ) : (
            <div className={LIST}>
              {shown.map((sub) => (
                <SubscriptionCard key={sub.id} subscription={sub} onClick={() => openEdit(sub)} />
              ))}
            </div>
          )}
        </div>
      )}

      {modal == "create" && <CreateSubscriptionModal onClose={() => setModal(null)} />}
      {modal == "edit" && (
        <EditSubscriptionModal
          subscription={selectedSubscription}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}
