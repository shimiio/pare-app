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
  lastPaymentOnOrBefore,
  nthPaymentIso,
  sanitizePriceInput,
  todayIso,
} from "../../utils/subscriptionUtils";
import { describeDue, getDaysUtil } from "../../utils/dateUtils";
import { CURRENCIES, getDomain } from "../../utils/formatUtils";
import { Choice, Field, FormErrors, Select } from "../ui/Form";
import { INPUT, MODAL_BODY, MODAL_FOOTER } from "../ui/surfaces";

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

type EndMode = "never" | "after" | "date";

// How exact the payment day is: most services charge on the day, some a few days either side
const FLEX_CHOICES = [0, 1, 2, 3, 7];
const flexLabel = (days: number) => (days === 0 ? "Exact" : `± ${days}`);

const ENDS = [
  { value: "never" as EndMode, label: "Never" },
  { value: "after" as EndMode, label: "After" },
  { value: "date" as EndMode, label: "On a date" },
];

const TRIAL = [
  { value: "no", label: "No" },
  { value: "yes", label: "Yes" },
];

const DATE_INPUT = `${INPUT} cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60 hover:[&::-webkit-calendar-picker-indicator]:opacity-100`;

const isFullDate = (iso: string) => iso.length === 10 && !isNaN(Date.parse(iso));

// yyyy-mm-dd plus some days, for a trial's default length
const addDays = (iso: string, days: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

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
  // The footer buttons; canSubmit is false while the price is empty or a date is not complete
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
  // A free trial: nothing is paid before trialEnd, the first payment is on it
  const [hasTrial, setHasTrial] = useState(!!initial?.trialEndsOn);
  const [trialEnd, setTrialEnd] = useState(initial?.trialEndsOn?.slice(0, 10) ?? "");
  // When it stops charging. A saved end comes back as a date: the number of payments is
  // only a quicker way to pick one, it is not stored.
  const [endMode, setEndMode] = useState<EndMode>(initial?.endsOn ? "date" : "never");
  const [endAfter, setEndAfter] = useState("1");
  const [endDate, setEndDate] = useState(initial?.endsOn?.slice(0, 10) ?? "");
  const [flex, setFlex] = useState(initial?.dateFlexDays ?? 0);

  // Ask for the icon only once typing stops, not for every letter of the address
  useEffect(() => {
    const timer = setTimeout(() => setIconUrl(serviceUrl), 800);
    return () => clearTimeout(timer);
  }, [serviceUrl]);

  const isValidDate = isFullDate(startDate);
  const trialOk = !hasTrial || (isFullDate(trialEnd) && trialEnd > startDate);
  const payments = Number(endAfter);
  const endOk =
    endMode === "never" ||
    (endMode === "after" && Number.isInteger(payments) && payments >= 1) ||
    (endMode === "date" && isFullDate(endDate));
  const datesOk = isValidDate && trialOk && endOk;
  // An empty price must not slip through as 0 now that 0 (free) is a real price
  const canSubmit = datesOk && price !== "";

  // Payments are counted from the end of the trial when there is one, else from the start
  const anchor = hasTrial ? trialEnd : startDate;
  const endsOn = !datesOk || endMode === "never" ? null : endMode === "after" ? nthPaymentIso(anchor, cycle, payments) : endDate;
  // With an approximate date, a payment a day or two back is still the one awaited (the job
  // keeps it until its window is over), so saving the form must not skip it either
  const upcoming = datesOk ? calculateNextBilling(anchor, cycle, undefined, flex) : "";
  // Past its end there is no next payment: it is saved as stopped, on its last payment
  const ended = !!upcoming && endsOn !== null && upcoming > endsOn;
  const nextBilling = ended ? lastPaymentOnOrBefore(anchor, cycle, endsOn!) : upcoming;
  const isFirstAfterTrial = hasTrial && nextBilling === trialEnd;
  const daysToNext = nextBilling && !ended ? getDaysUtil(nextBilling) : null;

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
      status: ended ? Status.Cancelled : status,
      nextBillingDate: nextBilling,
      startDate,
      serviceUrl,
      trialEndsOn: hasTrial ? trialEnd : null,
      endsOn,
      dateFlexDays: flex,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col text-left">
      {/* One column on phones and tablets; from lg two, side by side: what it is on the
          left, when it is paid on the right, so the modal is not taller than the screen */}
      <div className={`${MODAL_BODY} lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8`}>
        <div className="flex flex-col gap-5">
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
        </div>

        <div className="flex flex-col gap-5">
          <Field label="Started on">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={DATE_INPUT}
            />
          </Field>

          <Choice
            label="Free trial"
            value={hasTrial ? "yes" : "no"}
            options={TRIAL}
            onChange={(value) => {
              setHasTrial(value === "yes");
              // Two weeks is the usual trial; easy to change
              if (value === "yes" && !trialEnd && isValidDate) setTrialEnd(addDays(startDate, 14));
            }}
          />
          {hasTrial && (
            <Field label="Free until" hint="The first payment is on this day">
              <input
                type="date"
                value={trialEnd}
                min={startDate}
                onChange={(e) => setTrialEnd(e.target.value)}
                className={DATE_INPUT}
              />
            </Field>
          )}

          <Choice
            label="Charge day"
            value={flex}
            // A saved value that is not one of the usual ones stays a choice
            options={(FLEX_CHOICES.includes(flex) ? FLEX_CHOICES : [...FLEX_CHOICES, flex].sort((a, b) => a - b)).map(
              (days) => ({ value: days, label: flexLabel(days) }),
            )}
            onChange={setFlex}
          />

          <Choice label="Ends" value={endMode} options={ENDS} onChange={setEndMode} />
          {endMode === "after" && (
            <Field
              label="Number of payments"
              hint={endsOn ? `The last one is on ${longDate(endsOn)}` : "1 is a one-off payment"}
            >
              <input
                type="text"
                inputMode="numeric"
                value={endAfter}
                onChange={(e) => setEndAfter(e.target.value.replace(/\D/g, "").slice(0, 3))}
                className={`${INPUT} tabular-nums`}
              />
            </Field>
          )}
          {endMode === "date" && (
            <Field label="Last day" hint="No payment after this day">
              <input
                type="date"
                value={endDate}
                min={anchor || undefined}
                onChange={(e) => setEndDate(e.target.value)}
                className={DATE_INPUT}
              />
            </Field>
          )}

          {/* Label and date stacked, "in N days" on the right: the line stays short enough
              for a narrow phone whichever cycle is picked, instead of wrapping word by word */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-pear/15 bg-pear/5 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-xs text-fg-3">
                {ended ? "Ended, last payment" : isFirstAfterTrial ? "First payment, after the free trial" : "Next payment"}
                {!ended && flex > 0 && `, give or take ${flex} ${flex === 1 ? "day" : "days"}`}
              </p>
              <p className="text-sm text-fg">
                {nextBilling ? `${flex > 0 && !ended ? "≈ " : ""}${longDate(nextBilling)}` : isValidDate ? "Pick the dates" : "Pick a start date"}
              </p>
            </div>
            {ended && (
              <span className="shrink-0 whitespace-nowrap rounded-lg bg-fg/5 px-2 py-1 text-xs font-medium text-fg-3">
                Ended
              </span>
            )}
            {daysToNext !== null && (
              <span className="shrink-0 whitespace-nowrap rounded-lg bg-pear/10 px-2 py-1 text-xs font-medium text-pear">
                {describeDue(daysToNext, flex)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className={MODAL_FOOTER}>
        <FormErrors errors={errors} />
        {actions(canSubmit)}
      </div>
    </form>
  );
}
