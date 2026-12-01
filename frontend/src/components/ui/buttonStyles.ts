import { cn } from "#lib/utils";

const VARIANTS = {
  // The one main action on a screen: pear green with dark ink text
  primary: "bg-pear text-ink hover:bg-pear-light disabled:hover:bg-pear shadow-md shadow-pear/10",
  // Everything else
  secondary: "bg-fg/5 text-fg border border-fg/10 hover:bg-fg/10 disabled:hover:bg-fg/5",
  // Needs attention but is not destructive, like verifying an email
  warning: "bg-amber/10 text-amber border border-amber/30 hover:bg-amber/20",
  // Deletes something for good
  danger: "bg-danger/15 text-danger border border-danger/30 hover:bg-danger/30 hover:border-danger/50",
};

const SIZES = {
  // Inline actions; taller on phones so they are easy to tap
  sm: "px-3 py-3 md:py-1.5 text-xs rounded-lg",
  md: "px-4 py-2 text-sm rounded-lg",
  // The submit button at the bottom of a modal
  lg: "w-full py-3 text-xs 2xl:text-sm font-semibold rounded-xl",
};

export type ButtonVariant = keyof typeof VARIANTS;
export type ButtonSize = keyof typeof SIZES;

// The classes of <Button>, for links that should look like one (a Link to "/" on the 404 page).
// Text inside must not carry its own color class, or it overrides the variant's text color.
export const buttonClasses = (
  variant: ButtonVariant = "secondary",
  size: ButtonSize = "md",
  className?: string,
) =>
  cn(
    "inline-flex shrink-0 items-center justify-center gap-1.5 font-medium cursor-pointer",
    "transition-[color,background-color,border-color,transform] duration-150 active:scale-98",
    "disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
