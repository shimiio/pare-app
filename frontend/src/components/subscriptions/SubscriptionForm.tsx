import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import {
  BillingCycle,
  Status,
  type BillingCycleValue,
  type StatusValue,
  type Subscription,
  type WriteSubscription,
} from "../../types";
import {
  calculateNextBilling,
  sanitizePriceInput,
  todayIso,
} from "../../utils/subscriptionUtils";
import { formatDaysUntil, getDaysUtil } from "../../utils/dateUtils";
import { getDomain } from "../../utils/formatUtils";
import { Choice, Field, FormErrors, Select } from "../ui/Form";
import { INPUT, MODAL_BODY, MODAL_FOOTER } from "../ui/surfaces";

const CURRENCIES = [
  ["EUR", "€"],
  ["USD", "$"],
  ["GBP", "£"],
  ["UAH", "₴"],
  ["CZK", "Kč"],
  ["PLN", "zł"],
  ["JPY", "¥"],
] as const;

const CYCLES = [
  { value: BillingCycle.Monthly, label: "Monthly" },
  { value: BillingCycle.Yearly, label: "Yearly" },
  { value: BillingCycle.Weekly, label: "Weekly" },
  { value: BillingCycle.EveryTwentyEightDays, label: "28 days" },
];

const STATUSES = [
  { value: Status.Active, label: "Active" },
  { value: Status.Paused, label: "Paused" },
  { value: Status.Cancelled, label: "Cancelled" },
];

const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

interface SubscriptionFormProps {
  initial?: Subscription; // given when editing
  errors: string[];
  onSubmit: (data: WriteSubscription) => void;
  // The footer buttons; canSubmit is false while the start date is not a full date
  actions: (canSubmit: boolean) => React.ReactNode;
}

// The fields of a subscription, shared by the create and edit modals so the two can't drift
// apart. Status is only asked when editing: a new subscription is always active.
export default function SubscriptionForm({ initial, errors, onSubmit, actions }: SubscriptionFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [price, setPrice] = useState(initial?.price?.toString() ?? "");
  const [currency, setCurrency] = useState(initial?.currency ?? "EUR");
  const [cycle, setCycle] = useState<BillingCycleValue>(initial?.billingCycle ?? BillingCycle.Monthly);
  const [status, setStatus] = useState<StatusValue>(initial?.status ?? Status.Active);
  const [startDate, setStartDate] = useState(initial?.startDate?.slice(0, 10) ?? todayIso());
  const [serviceUrl, setServiceUrl] = useState(initial?.serviceUrl ?? "");
  const [iconUrl, setIconUrl] = useState(initial?.serviceUrl ?? "");

  // Ask for the icon only once typing stops, not for every letter of the address
  useEffect(() => {
    const timer = setTimeout(() => setIconUrl(serviceUrl), 800);
    return () => clearTimeout(timer);
  }, [serviceUrl]);

  const isValidDate = startDate.length === 10 && !isNaN(Date.parse(startDate));
  const nextBilling = isValidDate ? calculateNextBilling(startDate, cycle) : "";
  const daysToNext = nextBilling ? getDaysUtil(nextBilling) : null;

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const result = sanitizePriceInput(e.target.value);
    if (result !== null) setPrice(result);
  };

  // "12." becomes "12" when leaving the field
  const handlePriceBlur = () => {
    if (price.endsWith(".")) setPrice(price.slice(0, -1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      name,
      price: Number(price),
      currency,
      billingCycle: cycle,
      status,
      nextBillingDate: nextBilling,
      startDate,
      serviceUrl,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col text-left">
      <div className={MODAL_BODY}>
        <Field label="Service">
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-3 flex text-fg-4">
              {iconUrl.length > 3 ? (
                <img
                  src={`https://www.google.com/s2/favicons?domain=${getDomain(iconUrl)}&sz=64`}
                  width={18}
                  height={18}
                  className="rounded-sm object-contain"
                  alt=""
                />
              ) : (
                <Star size={16} />
              )}
            </span>
            <input
              type="text"
              value={name}
              placeholder="e.g. Netflix"
              onChange={(e) => setName(e.target.value)}
              autoComplete="off"
              className={`${INPUT} pl-10`}
            />
          </div>
        </Field>

        <Field label="Website" hint="Optional, only used to show the service's icon">
          <input
            type="text"
            value={serviceUrl}
            placeholder="netflix.com"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => setServiceUrl(e.target.value)}
            autoComplete="off"
            className={INPUT}
          />
        </Field>

        <div className="grid grid-cols-5 gap-3">
          <Field label="Price" className="col-span-3">
            <input
              type="text"
              inputMode="decimal"
              value={price}
              placeholder="0.00"
              onChange={handlePriceChange}
              onBlur={handlePriceBlur}
              autoComplete="off"
              className={`${INPUT} tabular-nums`}
            />
          </Field>
          <Field label="Currency" className="col-span-2">
            <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map(([code, symbol]) => (
                <option key={code} value={code}>
                  {code} {symbol}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Choice label="Billed" value={cycle} options={CYCLES} onChange={setCycle} />

        {initial && <Choice label="Status" value={status} options={STATUSES} onChange={setStatus} />}

        <Field label="Started on">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={`${INPUT} cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60 hover:[&::-webkit-calendar-picker-indicator]:opacity-100`}
          />
        </Field>

        {/* Label and date stacked, "in N days" on the right: the line stays short enough
            for a narrow phone whichever cycle is picked, instead of wrapping word by word */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-pear/15 bg-pear/5 px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-xs text-fg-3">Next payment</p>
            <p className="text-sm text-fg">
              {nextBilling ? longDate(nextBilling) : "Pick a start date"}
            </p>
          </div>
          {daysToNext !== null && (
            <span className="shrink-0 whitespace-nowrap rounded-lg bg-pear/10 px-2 py-1 text-xs font-medium text-pear">
              {formatDaysUntil(daysToNext)}
            </span>
          )}
        </div>
      </div>

      <div className={MODAL_FOOTER}>
        <FormErrors errors={errors} />
        {actions(isValidDate)}
      </div>
    </form>
  );
}
