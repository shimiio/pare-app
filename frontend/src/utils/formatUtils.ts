export const formatCurrency = (
  amount: number | undefined,
  currencyCode: string,
) => {
  if (amount === undefined || amount === null) {
    return "-";
  }

  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: currencyCode,
    currencyDisplay: "narrowSymbol",
    // Whole amounts without cents ("100 $"), anything else always with two digits:
    // "4,50 €", not "4,5 €"
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
};

// convert service URL to the domain
export const getDomain = (url: string) => {
  try {
    if (!url || url.length <= 3) return "";

    const withProtocol = url.startsWith("http") ? url : `https://${url}`;
    const hostname = new URL(withProtocol).hostname;

    return hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

// The currencies the app converts between, with the symbol shown next to the code
export const CURRENCIES = [
  ["EUR", "€"],
  ["USD", "$"],
  ["GBP", "£"],
  ["UAH", "₴"],
  ["CZK", "Kč"],
  ["PLN", "zł"],
  ["JPY", "¥"],
] as const;
