import { utcDay } from "./analyticsUtils";

const DAY_MS = 24 * 60 * 60 * 1000;

// Whole calendar days from today (in the user's time zone) to a yyyy-mm-dd date.
// Compares dates, not moments: subtracting "now" from the date's UTC midnight and rounding
// up gave one day too many between local midnight and 01:00 (02:00 in summer) in Europe.
export const getDaysUtil = (date: string, now: Date = new Date()): number => {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - utcDay(now)) / DAY_MS);
};

// "today", "tomorrow", "in 3 days" ("yesterday", "3 days ago" for a date already passed).
// Intl picks the right word and plural, so there is no "in 1 days".
const relativeDays = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export const formatDaysUntil = (days: number): string =>
  relativeDays.format(days, "day");

// When a payment is due, said for a person. An approximate date is "in ~5 days"; inside its
// window, before or after the date, it is "any day now" rather than "2 days ago": the job
// leaves the date in place until the window is over, so it is not late yet.
export const describeDue = (days: number, flex = 0): string => {
  if (flex <= 0) return formatDaysUntil(days);
  if (Math.abs(days) <= flex) return "any day now";
  return days > 0 ? `in ~${days} days` : formatDaysUntil(days);
};

// The day count to pick a colour by: inside an approximate window it counts as due today
export const dueUrgencyDays = (days: number, flex = 0) =>
  flex > 0 && Math.abs(days) <= flex ? 0 : days;

// Urgency in two steps: amber when a payment is close, red only once it is overdue,
// so red keeps meaning "something is wrong"
export const getUrgencyTextColor = (days: number) => {
  if (days < 0) return "text-danger";
  if (days <= 3) return "text-amber";
  if (days <= 7) return "text-peel";
  return "text-pear";
};

// get label color from day number
export const getLabelColor = (days: number) => {
  if (days < 0) return "bg-danger/10 border-danger/20 text-danger";
  if (days <= 3) return "bg-amber/10 border-amber/20 text-amber";
  if (days <= 7) return "bg-peel/5 border-peel/15 text-peel";
  return "bg-pear/10 border-pear/20 text-pear";
};
