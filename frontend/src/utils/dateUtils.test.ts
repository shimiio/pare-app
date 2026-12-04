import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { describeDue, dueUrgencyDays, formatDaysUntil, getDaysUtil, getLabelColor } from "./dateUtils";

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

  it("should return -32 days for date 32 days in the past", () => {
    expect(getDaysUtil("2026-05-01")).toBe(-32);
  });

  it("should count calendar days just after local midnight", () => {
    // 00:30 local time on 2 Dec; east of UTC it is still 1 Dec in UTC
    expect(getDaysUtil("2026-12-09", new Date(2026, 11, 2, 0, 30))).toBe(7);
    expect(getDaysUtil("2026-12-02", new Date(2026, 11, 2, 23, 59))).toBe(0);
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

describe("approximate dates", () => {
  it("says the usual thing for an exact date", () => {
    expect(describeDue(3)).toBe("in 3 days");
    expect(describeDue(-2)).toBe("2 days ago");
  });

  it("says any day now inside the window, before or after the date", () => {
    expect(describeDue(2, 2)).toBe("any day now");
    expect(describeDue(-1, 2)).toBe("any day now");
    expect(dueUrgencyDays(-1, 2)).toBe(0);
  });

  it("says about how many days outside the window", () => {
    expect(describeDue(9, 2)).toBe("in ~9 days");
    expect(describeDue(-4, 2)).toBe("4 days ago");
    expect(dueUrgencyDays(-4, 2)).toBe(-4);
  });
});
