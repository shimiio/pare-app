// The time zone this device is set to, as an IANA id ("Europe/Vienna")
export const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

// Every zone the browser knows, for the picker. The saved one is kept in the list even if
// this browser does not know it, so the picker never shows a value that is not an option.
export const timeZoneOptions = (current: string | null) => {
  const zones = Intl.supportedValuesOf("timeZone");
  return current && !zones.includes(current) ? [current, ...zones] : zones;
};

// "Europe/Vienna" → "Europe / Vienna", "America/Argentina/Buenos_Aires" → "America / Argentina / Buenos Aires"
export const formatTimeZone = (zone: string) => zone.replaceAll("_", " ").replaceAll("/", " / ");

// 9 → "09:00"
export const formatHour = (hour: number) => `${String(hour).padStart(2, "0")}:00`;
