import PeelBar from "#components/ui/PeelBar";
import {
  BILLING_CYCLE_NAMES,
  BillingCycle,
  Status,
  type Subscription,
} from "../../types";
import { formatCurrency } from "../../utils/formatUtils";
import {
  describeDue,
  dueUrgencyDays,
  getDaysUtil,
  getUrgencyTextColor,
} from "../../utils/dateUtils";
import { getBillingCycleSpan } from "../../utils/subscriptionUtils";
import { isInTrial } from "../../utils/analyticsUtils";
import ServiceIcon from "./ServiceIcon";

interface SubscriptionCardProps {
  subscription: Subscription;
  onClick: () => void;
}

const CYCLE_DAYS = {
  [BillingCycle.Monthly]: 30,
  [BillingCycle.Yearly]: 365,
  [BillingCycle.Weekly]: 7,
  [BillingCycle.EveryTwentyEightDays]: 28,
};

const STATUS_NAMES = {
  [Status.Paused]: "Paused",
  [Status.Cancelled]: "Cancelled",
};

// "2 Dec"
const shortDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

// One subscription in the full list. Active ones show their next date and how far the cycle
// has peeled; paused and cancelled ones are dimmed and say so instead.
export default function SubscriptionCard({ subscription, onClick }: SubscriptionCardProps) {
  const isActive = subscription.status === Status.Active;
  const inTrial = isActive && isInTrial(subscription);
  const flex = subscription.dateFlexDays ?? 0;
  // Stopped on its own at its end date, not cancelled by hand
  const hasEnded =
    subscription.status === Status.Cancelled && !!subscription.endsOn && getDaysUtil(subscription.endsOn) < 0;
  const days = getDaysUtil(subscription.nextBillingDate);
  const cycleName = BILLING_CYCLE_NAMES[subscription.billingCycle] ?? "Unknown";
  const perDay =
    subscription.price && subscription.price > 0
      ? subscription.price / (CYCLE_DAYS[subscription.billingCycle] ?? 30)
      : undefined;

  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3.5 px-4 md:px-5 py-3.5 text-left hover:bg-fg/3 active:bg-fg/5 transition-colors duration-200 cursor-pointer ${isActive ? "" : "opacity-60 hover:opacity-90"}`}
    >
      <ServiceIcon subscription={subscription} />

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <span className="truncate text-sm 2xl:text-base text-fg">{subscription.name}</span>
          <span className="shrink-0 text-sm 2xl:text-base font-semibold tabular-nums text-fg">
            {subscription.price === 0 ? "Free" : formatCurrency(subscription.price, subscription.currency)}
          </span>
        </div>

        <div className="mt-0.5 flex items-baseline justify-between gap-3 text-xs text-fg-4">
          <span className="truncate">
            {inTrial ? (
              // What matters during a trial is the day it starts costing
              <span className="text-amber">Free until {shortDate(subscription.trialEndsOn!)}</span>
            ) : (
              <>
                {cycleName} ·{" "}
                {isActive
                  ? `${flex > 0 ? "≈ " : ""}${shortDate(subscription.nextBillingDate)}`
                  : hasEnded
                    ? `Ended ${shortDate(subscription.endsOn!)}`
                    : STATUS_NAMES[subscription.status as keyof typeof STATUS_NAMES]}
                {isActive && subscription.endsOn && ` · last ${shortDate(subscription.endsOn)}`}
              </>
            )}
          </span>
          {perDay !== undefined && (
            <span className="shrink-0 tabular-nums">
              {formatCurrency(perDay, subscription.currency)}/day
            </span>
          )}
        </div>

        {isActive && (
          <div className="flex items-center gap-3 mt-2">
            {/* Capped so the cells stay square-ish on wide screens instead of turning into dashes */}
            <PeelBar
              progress={getBillingCycleSpan(subscription).progress}
              className="flex-1 max-w-64"
            />
            <span className={`shrink-0 text-xs font-medium ${getUrgencyTextColor(dueUrgencyDays(days, flex))}`}>
              {describeDue(days, flex)}
            </span>
          </div>
        )}
      </div>
    </button>
  );
}
