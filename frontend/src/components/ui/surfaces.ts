// Frosted glass at its weakest: the pixel background shows through, only softened. No
// border: a faint light line along the top edge and the blur itself mark where it ends.
export const GLASS =
  "bg-surface/45 backdrop-blur-sm inset-shadow-2xs inset-shadow-fg/8 shadow-lg shadow-ink/15";

// The card every page section sits on
export const CARD = `${GLASS} rounded-2xl`;

// Colors for things charted side by side, in the order they are handed out. All from the
// pear sprite, picked so neighbours differ in lightness as well as in hue.
export const SERIES_COLORS = [
  "bg-pear",
  "bg-peel",
  "bg-amber",
  "bg-pear-dark",
  "bg-peel-shade",
  "bg-stem",
];
export const OTHER_COLOR = "bg-fg/15";

// One look for every text field: a dark well in the card, a pear edge while typing
export const INPUT =
  "w-full bg-ink/40 border border-fg/10 rounded-xl px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-5 outline-none transition-colors hover:border-fg/20 focus:border-pear/60 focus:bg-ink/60 disabled:opacity-50";

// The two parts of a form in a modal: the fields, then a footer with errors and actions
export const MODAL_BODY = "flex flex-col gap-5 px-5 md:px-6 pb-6";
export const MODAL_FOOTER = "flex flex-col gap-3 px-5 md:px-6 py-4 border-t border-fg/6 bg-ink/25";
