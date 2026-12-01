import PeelBar from "#components/ui/PeelBar";
import type { Subscription } from "../../types";
import { formatCurrency } from "../../utils/formatUtils";
import {
  formatDaysUntil,
  getDaysUtil,
  getUrgencyTextColor,
} from "../../utils/dateUtils";
import { getBillingCycleSpan } from "../../utils/subscriptionUtils";
import ServiceIcon from "./ServiceIcon";

interface UpcomingRowProps {
  subscription: Subscription;
  onClick: () => void;
}

// One payment on the dashboard: name and price, and under them how far its cycle has peeled
export default function UpcomingRow({ subscription, onClick }: UpcomingRowProps) {
  const days = getDaysUtil(subscription.nextBillingDate);
  const { progress } = getBillingCycleSpan(subscription);

  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3.5 px-4 md:px-5 py-3.5 text-left hover:bg-fg/3 active:bg-fg/5 transition-colors duration-200 cursor-pointer"
    >
      <ServiceIcon subscription={subscription} />

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <span className="truncate text-sm 2xl:text-base text-fg">
            {subscription.name}
          </span>
          <span className="shrink-0 text-sm 2xl:text-base font-semibold tabular-nums text-fg">
            {formatCurrency(subscription.price, subscription.currency)}
          </span>
        </div>

        <div className="flex items-center gap-3 mt-2">
          <PeelBar progress={progress} className="flex-1" />
          <span
            className={`shrink-0 w-20 text-right text-xs font-medium ${getUrgencyTextColor(days)}`}
          >
            {formatDaysUntil(days)}
          </span>
        </div>
      </div>
    </button>
  );
}
