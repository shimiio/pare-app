import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { INPUT } from "./surfaces";


interface FieldProps {
  label: string;
  hint?: string; // a short line under the control
  className?: string;
  children: React.ReactNode;
}

// A label wrapped around its control, so clicking the label focuses it and screen
// readers read the label with the field: no id to keep in step by hand
export function Field({ label, hint, className = "", children }: FieldProps) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="px-1 text-xs font-medium text-fg-3">{label}</span>
      {children}
      {hint && <span className="px-1 text-xs text-fg-4">{hint}</span>}
    </label>
  );
}

export function Select({
  className = "",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={`${INPUT} appearance-none pr-9 cursor-pointer ${className}`}>
        {children}
      </select>
      <ChevronDown
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg-4"
      />
    </div>
  );
}

interface ChoiceProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

// A row of options where one is picked, for short lists that fit side by side (billing
// cycle, status): every option is visible and one tap away, unlike a dropdown. Real
// radio inputs underneath, so arrow keys and screen readers work as usual.
export function Choice<T extends string | number>({ label, value, options, onChange }: ChoiceProps<T>) {
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 px-1 text-xs font-medium text-fg-3">{label}</legend>
      <div className="grid grid-flow-col auto-cols-fr gap-1 rounded-xl border border-fg/10 bg-ink/40 p-1">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="block rounded-lg px-1 py-1.5 text-center text-sm text-fg-3 transition-colors hover:text-fg peer-checked:bg-pear peer-checked:font-medium peer-checked:text-ink peer-focus-visible:ring-2 peer-focus-visible:ring-pear/60">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// What the API said went wrong, under the form. role="alert" so it is read out when it appears.
export function FormErrors({ errors }: { errors: string[] }) {
  if (!errors.length) return null;
  return (
    <ul role="alert" className="flex flex-col gap-1 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
      {errors.map((error) => (
        <li key={error}>{error}</li>
      ))}
    </ul>
  );
}
