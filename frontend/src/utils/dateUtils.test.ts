import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { formatDaysUntil, getDaysUtil, getLabelColor } from "./dateUtils";

describe("getDaysUtil", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-02"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should return 8 days for date 8 days in the future", () => {
    expect(getDaysUtil("2026-06-10")).toBe(8);
  });

  it("should return 0 days for current date", () => {
    expect(getDaysUtil("2026-06-02")).toBe(0);
  });

  it("should return -33 days for date 32 days in the past", () => {
    expect(getDaysUtil("2026-05-01")).toBe(-32);
  });
});

describe("getLabelColor", () => {
  it("should return red color only for overdue payments", () => {
    expect(getLabelColor(-1)).toBe(
      "bg-danger/10 border-danger/20 text-danger",
    );
  });

  it("should return amber color for 0-3 days", () => {
    expect(getLabelColor(0)).toBe("bg-amber/10 border-amber/20 text-amber");
    expect(getLabelColor(3)).toBe("bg-amber/10 border-amber/20 text-amber");
  });

  it("should return peel color for 4-7 days", () => {
    expect(getLabelColor(4)).toBe("bg-peel/5 border-peel/15 text-peel");
    expect(getLabelColor(7)).toBe("bg-peel/5 border-peel/15 text-peel");
  });

  it("should return pear color for 8+ days", () => {
    expect(getLabelColor(8)).toBe("bg-pear/10 border-pear/20 text-pear");
    expect(getLabelColor(10)).toBe("bg-pear/10 border-pear/20 text-pear");
  });
});

describe("formatDaysUntil", () => {
  it("should use words for today and tomorrow", () => {
    expect(formatDaysUntil(0)).toBe("today");
    expect(formatDaysUntil(1)).toBe("tomorrow");
  });

  it("should count further days in a correct plural", () => {
    expect(formatDaysUntil(3)).toBe("in 3 days");
  });

  it("should describe a passed date", () => {
    expect(formatDaysUntil(-2)).toBe("2 days ago");
  });
});
