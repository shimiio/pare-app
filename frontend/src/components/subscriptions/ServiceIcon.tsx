import type { Subscription } from "../../types";
import { getDomain } from "../../utils/formatUtils";

interface ServiceIconProps {
  subscription: Pick<Subscription, "serviceUrl" | "name">;
}

// Tile colors for services without a website, all from the pear palette. The name picks one,
// so the same service always gets the same tile and neighbours in a list usually differ.
const TILES = [
  "bg-pear/15 text-pear-light",
  "bg-peel/10 text-peel",
  "bg-amber/15 text-amber",
  "bg-pear-dark/30 text-pear",
  "bg-peel-shade/15 text-peel-shade",
];

const tileFor = (name: string) => {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return TILES[Math.abs(hash) % TILES.length];
};

// The service's favicon, or its first letter on a tile when it has no website. Always 24px.
export default function ServiceIcon({ subscription }: ServiceIconProps) {
  if (subscription.serviceUrl.length > 3) {
    return (
      <img
        src={`https://www.google.com/s2/favicons?domain=${getDomain(subscription.serviceUrl)}&sz=64`}
        width={24}
        height={24}
        alt=""
        className="rounded-sm shrink-0"
      />
    );
  }

  const letter = subscription.name.trim().charAt(0).toUpperCase() || "?";

  return (
    <span
      aria-hidden="true"
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm font-pixel text-base font-medium leading-none select-none ${tileFor(subscription.name)}`}
    >
      {letter}
    </span>
  );
}
