import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import Button from "#components/ui/Button";
import { Field, FormErrors, Select } from "#components/ui/Form";
import { INPUT } from "../../components/ui/surfaces";
import { updateUserCurrency, updateUserReminders, updateUserTimeZone } from "../../api/user";
import { sendVerificationEmail, verifyEmail } from "../../api/emailVerification";
import type { User } from "../../types";
import { getErrorMessages } from "../../utils/errorUtils";
import { CURRENCIES } from "../../utils/formatUtils";
import { deviceTimeZone, formatHour, formatTimeZone, timeZoneOptions } from "../../utils/timeZoneUtils";
import { Row, Section } from "./parts";

export default function PreferencesSection({ user }: { user: User }) {
  const [currency, setCurrency] = useState(user.currency);
  const [currencyErrors, setCurrencyErrors] = useState<string[]>([]);
  const queryClient = useQueryClient();

  const currencyMutation = useMutation({
    mutationFn: updateUserCurrency,
    onSuccess: () => {
      setCurrencyErrors([]);
      queryClient.invalidateQueries({ queryKey: ["user"] });
    },
    // Put the old value back: the dropdown must not show a currency that was not saved
    onError: (error) => {
      setCurrency(user.currency);
      setCurrencyErrors(getErrorMessages(error));
    },
  });

  return (
    <Section title="Preferences">
      <Row
        title="Currency"
        description="Every total and chart is shown in it"
        action={
          <div className="flex items-center gap-2">
            {currencyMutation.isSuccess && (
              <Check size={16} className="text-pear" aria-label="Saved" />
            )}
            <Select
              aria-label="Currency"
              className="w-32 py-2"
              value={currency}
              disabled={currencyMutation.isPending}
              onChange={(e) => {
                setCurrency(e.target.value);
                if (e.target.value !== user.currency) currencyMutation.mutate(e.target.value);
              }}
            >
              {CURRENCIES.map(([code, symbol]) => (
                <option key={code} value={code}>
                  {code} {symbol}
                </option>
              ))}
            </Select>
          </div>
        }
      >
        {currencyErrors.length > 0 && <FormErrors errors={currencyErrors} />}
      </Row>

      <TimeZoneRow user={user} />

      <Row
        title="Email reminders"
        description={
          user.isDemo
            ? "An email before each payment"
            : `An email ${daysText(user.reminderDaysBefore)} before each payment, at ${formatHour(user.reminderHour)}`
        }
        action={
          user.isDemo ? (
            <span className="rounded-lg bg-fg/5 px-2.5 py-1 text-xs font-medium text-fg-3">Off in the demo</span>
          ) : user.isEmailVerified ? (
            <span className="rounded-lg bg-pear/10 px-2.5 py-1 text-xs font-medium text-pear">On</span>
          ) : (
            <span className="rounded-lg bg-amber/10 px-2.5 py-1 text-xs font-medium text-amber">
              Off until verified
            </span>
          )
        }
      >
        {!user.isEmailVerified && !user.isDemo && <VerifyEmail email={user.email} />}
        {user.isEmailVerified && <ReminderSchedule user={user} />}
      </Row>
    </Section>
  );
}

const daysText = (days: number) => (days === 1 ? "1 day" : `${days} days`);

// The zone the jobs use for this user: when a payment day ends and when the reminder hour comes.
// It is filled in from the device on the first visit (useSyncTimeZone); here it can be changed.
function TimeZoneRow({ user }: { user: User }) {
  const [errors, setErrors] = useState<string[]>([]);
  const queryClient = useQueryClient();
  const device = deviceTimeZone();

  const mutation = useMutation({
    mutationFn: updateUserTimeZone,
    // Returned, so the mutation stays pending until the user is read again: the control
    // keeps the new value instead of flashing back to the old one in between
    onSuccess: () => {
      setErrors([]);
      return queryClient.invalidateQueries({ queryKey: ["user"] });
    },
    onError: (error) => setErrors(getErrorMessages(error)),
  });

  // What is saved, or what is being saved. Read from the user, not copied into state, so it
  // also shows the zone the app fills in on a first visit, and falls back by itself on an error.
  const zone = mutation.isPending ? mutation.variables : (user.timeZone ?? "");

  const save = (value: string) => {
    if (value && value !== user.timeZone) mutation.mutate(value);
  };

  return (
    <Row
      title="Time zone"
      description={
        // Travelling, or a new device: offer the device's zone instead of making them search for it
        user.timeZone && user.timeZone !== device ? (
          <button
            type="button"
            onClick={() => save(device)}
            className="text-left text-pear hover:text-pear-light duration-150 cursor-pointer"
          >
            Use this device's: {formatTimeZone(device)}
          </button>
        ) : (
          "Payment days and reminders follow it"
        )
      }
      stackOnPhone
      action={
        <div className="flex items-center gap-2">
          {mutation.isSuccess && <Check size={16} className="text-pear" aria-label="Saved" />}
          {/* flex-1: on a phone the list takes the rest of the line beside the check mark */}
          <div className="min-w-0 flex-1">
            <Select
              aria-label="Time zone"
              className="w-full sm:w-56 py-2"
              value={zone}
              disabled={mutation.isPending}
              onChange={(e) => save(e.target.value)}
            >
              {!zone && <option value="">Not set</option>}
              {timeZoneOptions(user.timeZone).map((z) => (
                <option key={z} value={z}>
                  {formatTimeZone(z)}
                </option>
              ))}
            </Select>
          </div>
        </div>
      }
    >
      {errors.length > 0 && <FormErrors errors={errors} />}
    </Row>
  );
}

const DAY_CHOICES = [1, 2, 3, 5, 7, 14];
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

// How many days ahead, and at what hour of the user's day, the reminder comes
function ReminderSchedule({ user }: { user: User }) {
  const [errors, setErrors] = useState<string[]>([]);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (next: { days: number; hour: number }) => updateUserReminders(next.days, next.hour),
    // Returned, so the mutation stays pending until the user is read again: the control
    // keeps the new value instead of flashing back to the old one in between
    onSuccess: () => {
      setErrors([]);
      return queryClient.invalidateQueries({ queryKey: ["user"] });
    },
    onError: (error) => setErrors(getErrorMessages(error)),
  });

  // What is saved, or what is being saved; after a failed save it is the saved one again,
  // so the controls never show a schedule that was not stored
  const { days, hour } = mutation.isPending
    ? mutation.variables
    : { days: user.reminderDaysBefore, hour: user.reminderHour };

  const save = (next: { days: number; hour: number }) => mutation.mutate(next);

  // The saved value stays a choice even if it is not one of the usual ones
  const dayChoices = DAY_CHOICES.includes(days) ? DAY_CHOICES : [...DAY_CHOICES, days].sort((a, b) => a - b);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Days before">
          <Select
            className="w-32 py-2"
            value={days}
            disabled={mutation.isPending}
            onChange={(e) => save({ days: Number(e.target.value), hour })}
          >
            {dayChoices.map((d) => (
              <option key={d} value={d}>
                {daysText(d)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="At">
          <Select
            className="w-28 py-2"
            value={hour}
            disabled={mutation.isPending}
            onChange={(e) => save({ days, hour: Number(e.target.value) })}
          >
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {formatHour(h)}
              </option>
            ))}
          </Select>
        </Field>
        {mutation.isSuccess && <Check size={16} className="mb-3 text-pear" aria-label="Saved" />}
      </div>
      <FormErrors errors={errors} />
    </div>
  );
}

// Reminders go out only to a verified address: send a 6-digit code, then type it in
function VerifyEmail({ email }: { email: string }) {
  const [code, setCode] = useState("");
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const queryClient = useQueryClient();

  const sendMutation = useMutation({
    mutationFn: sendVerificationEmail,
    onSuccess: () => {
      setIsCodeSent(true);
      setErrors([]);
    },
    onError: (error) => {
      const messages = getErrorMessages(error);
      // The API rate-limits sending; say what to do instead of "Too many requests"
      setErrors(
        messages.some((m) => m.includes("Too many request"))
          ? ["Please wait a minute before asking for a new code."]
          : messages,
      );
    },
  });

  const verifyMutation = useMutation({
    mutationFn: verifyEmail,
    onSuccess: () => {
      setIsCodeSent(false);
      setCode("");
      setErrors([]);
      queryClient.invalidateQueries({ queryKey: ["user"] });
    },
    onError: (error) => setErrors(getErrorMessages(error)),
  });

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-amber/20 bg-amber/5 p-3.5">
      {!isCodeSent ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-fg-3">
            Verify <span className="text-fg">{email}</span> to turn reminders on.
          </p>
          <Button
            size="sm"
            variant="warning"
            className="shrink-0"
            disabled={sendMutation.isPending}
            onClick={() => sendMutation.mutate()}
          >
            {sendMutation.isPending ? "Sending…" : "Send code"}
          </Button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (code.length === 6) verifyMutation.mutate(code);
          }}
          className="flex flex-col gap-3"
        >
          <p className="text-sm text-fg-3">
            We sent a 6-digit code to <span className="text-fg">{email}</span>.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              aria-label="Verification code"
              maxLength={6}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, ""));
                setErrors([]);
              }}
              autoFocus
              className={`${INPUT} w-32 text-center font-medium tracking-[0.3em] tabular-nums`}
            />
            <Button
              type="submit"
              size="sm"
              variant="warning"
              disabled={code.length !== 6 || verifyMutation.isPending}
            >
              {verifyMutation.isPending ? "Checking…" : "Verify"}
            </Button>
            <Button
              size="sm"
              disabled={sendMutation.isPending}
              onClick={() => sendMutation.mutate()}
            >
              Send again
            </Button>
          </div>
        </form>
      )}
      <FormErrors errors={errors} />
    </div>
  );
}
