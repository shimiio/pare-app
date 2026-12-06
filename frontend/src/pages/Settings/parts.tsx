import { useState } from "react";
import { cn } from "#lib/utils";
import Button from "#components/ui/Button";
import { Field, FormErrors } from "#components/ui/Form";
import { CARD, INPUT } from "../../components/ui/surfaces";
import { getErrorMessages } from "../../utils/errorUtils";

// A titled card of rows, the same section look as the other pages
export function Section({
  title,
  danger = false,
  children,
}: {
  title: string;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className={cn("px-1 text-sm font-medium", danger ? "text-danger" : "text-fg-3")}>{title}</h2>
      <div className={cn(CARD, "divide-y divide-fg/6", danger && "bg-danger/6 inset-shadow-danger/25")}>
        {children}
      </div>
    </section>
  );
}

// One setting: what it is on the left, its control on the right (on phones too: the
// controls are small, and stacking them under the text looked like a broken layout),
// and room below for a form that opens in place.
// stackOnPhone: for a wide control (the time zone list). Beside the text on a phone it
// leaves the text a narrow column, so there it goes under the text at full width instead.
export function Row({
  title,
  description,
  action,
  stackOnPhone = false,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  stackOnPhone?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 p-4 md:p-5">
      <div
        className={cn(
          "flex justify-between gap-3",
          stackOnPhone ? "flex-col sm:flex-row sm:items-center" : "items-center",
        )}
      >
        <div className="min-w-0">
          <p className="text-sm font-medium text-fg">{title}</p>
          {description && <div className="mt-0.5 text-sm text-fg-4 break-words">{description}</div>}
        </div>
        {action && <div className={cn("shrink-0", stackOnPhone && "w-full sm:w-auto")}>{action}</div>}
      </div>
      {children}
    </div>
  );
}

interface EditableRowProps {
  title: string;
  value: string;
  hint?: string;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  validate?: (value: string) => string | null; // a message, or null when fine
  save: (value: string) => Promise<unknown>;
}

// A value with an Edit button that turns into a field with Save / Cancel. Each value is
// edited on its own, so a failed email change can't hold back a name change.
export function EditableRow({ title, value, hint, inputProps, validate, save }: EditableRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const close = () => {
    setEditing(false);
    setDraft(value);
    setErrors([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (trimmed === value) return close();

    const problem = validate?.(trimmed);
    if (problem) return setErrors([problem]);

    setSaving(true);
    try {
      await save(trimmed);
      setEditing(false);
      setErrors([]);
    } catch (error) {
      setErrors(getErrorMessages(error));
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <Row
        title={title}
        description={<span className="text-fg-2">{value}</span>}
        action={
          <Button size="sm" onClick={() => setEditing(true)}>
            Edit
          </Button>
        }
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-4 md:p-5">
      <Field label={title} hint={hint}>
        <input
          {...inputProps}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setErrors([]);
          }}
          autoFocus
          className={INPUT}
        />
      </Field>
      <FormErrors errors={errors} />
      <div className="flex justify-end gap-2">
        <Button size="sm" onClick={close} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" size="sm" variant="primary" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
