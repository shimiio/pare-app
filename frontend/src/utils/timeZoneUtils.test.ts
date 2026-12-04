import { describe, expect, it } from "vitest";
import { formatHour, formatTimeZone, timeZoneOptions } from "./timeZoneUtils";

describe("timeZoneUtils", () => {
  it("formats zone ids for reading", () => {
    expect(formatTimeZone("Europe/Vienna")).toBe("Europe / Vienna");
    expect(formatTimeZone("America/Argentina/Buenos_Aires")).toBe("America / Argentina / Buenos Aires");
  });

  it("formats hours as a clock time", () => {
    expect(formatHour(9)).toBe("09:00");
    expect(formatHour(18)).toBe("18:00");
  });

  it("keeps a saved zone the browser does not list", () => {
    expect(timeZoneOptions("Europe/Vienna")).toContain("Europe/Vienna");
    expect(timeZoneOptions("Made/Up")[0]).toBe("Made/Up");
  });
});
