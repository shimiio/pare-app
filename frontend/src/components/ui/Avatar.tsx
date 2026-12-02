import { cn } from "#lib/utils";

// The first letter of the name in the pixel font on a pear tile: who is signed in
export default function Avatar({ name, size = "md" }: { name?: string; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center bg-pear/15 font-pixel leading-none text-pear select-none",
        size === "sm" ? "h-8 w-8 rounded-lg text-lg" : "h-12 w-12 rounded-xl text-2xl",
      )}
    >
      {name?.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
