// convert from YYYY - MM - DD to DD Month YYYY format
export const readableDate = (dateString: string): string => {
  const date = new Date(dateString);

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

// get the number of days between two dates
export const getDaysUtil = (date: string): number => {
  const today = new Date();
  const target = new Date(date);

  const diffMs = target.getTime() - today.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  return diffDays;
};

// "today", "tomorrow", "in 3 days" ("yesterday", "3 days ago" for a date already passed).
// Intl picks the right word and plural, so there is no "in 1 days".
const relativeDays = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export const formatDaysUntil = (days: number): string =>
  relativeDays.format(days, "day");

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
