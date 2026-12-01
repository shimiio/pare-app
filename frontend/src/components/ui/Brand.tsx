import Logo from "./Logo";

interface BrandProps {
  size?: "md" | "lg";
  className?: string;
}

// The pear and the name, lowercase in the pixel font like the sprite
export default function Brand({ size = "md", className = "" }: BrandProps) {
  const large = size === "lg";

  return (
    <div
      className={`flex flex-row items-center gap-2 ${className}`}
      title="pare: to cut the peel off a fruit, or to cut something down"
    >
      <Logo scale={large ? 3 : 2} />
      <span
        className={`font-pixel font-medium leading-none text-fg ${large ? "text-3xl" : "text-2xl"}`}
      >
        pare
      </span>
    </div>
  );
}
