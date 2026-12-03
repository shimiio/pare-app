import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import Button from "#components/ui/Button";
import { FormErrors, Select } from "#components/ui/Form";
import { INPUT } from "../../components/ui/surfaces";
import { updateUserCurrency } from "../../api/user";
import { sendVerificationEmail, verifyEmail } from "../../api/emailVerification";
import type { User } from "../../types";
import { getErrorMessages } from "../../utils/errorUtils";
import { CURRENCIES } from "../../utils/formatUtils";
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

      <Row
        title="Email reminders"
        description="An email 3 days before each payment"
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
      </Row>
    </Section>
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
