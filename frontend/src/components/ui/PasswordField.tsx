import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { INPUT } from "./surfaces";

interface PasswordFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "id" | "className"> {
  label: string;
  hint?: string; // a short line under the control
}

// A password with our own show/hide button, the same in every browser: only Edge has one
// built in, and it is hidden here. Looks like Field, but the label is tied by id instead of
// wrapped around, or screen readers would read the button as part of the field's name.
export default function PasswordField({ label, hint, ...props }: PasswordFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="px-1 text-xs font-medium text-fg-3">
        {label}
      </label>
      <div className="relative">
        {/* Shown, it is a plain text field: no spell check, which can send the text to a server */}
        <input
          {...props}
          id={id}
          type={visible ? "text" : "password"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={hint && `${id}-hint`}
          className={`${INPUT} pr-11 [&::-ms-reveal]:hidden`}
        />
        <button
          type="button"
          aria-label="Show password"
          aria-pressed={visible}
          aria-controls={id}
          // Keeps the cursor in the field, so the phone keyboard stays open
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setVisible(!visible)}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-xl text-fg-4 transition-colors hover:text-fg cursor-pointer"
        >
          <Icon size={16} aria-hidden="true" />
        </button>
      </div>
      {hint && (
        <span id={`${id}-hint`} className="px-1 text-xs text-fg-4">
          {hint}
        </span>
      )}
    </div>
  );
}
