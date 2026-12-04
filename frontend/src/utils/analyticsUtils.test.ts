import { describe, it, expect } from "vitest";
import { BillingCycle, Status, type Subscription } from "../types";
import {
  allocateCells,
  countPaymentsSince,
  getUpcomingPayments,
  isInTrial,
  nthPayment,
} from "./analyticsUtils";

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const at = (day: string) => new Date(`${day}T15:00:00`);

const sub = (partial: Partial<Subscription>): Subscription => ({
  id: 1,
  name: "Test",
  price: 10,
  currency: "EUR",
  billingCycle: BillingCycle.Monthly,
  status: Status.Active,
  nextBillingDate: "2026-12-05",
  startDate: "2026-01-05",
  serviceUrl: "",
  ...partial,
});

describe("nthPayment", () => {
  it("should keep the day of the month after a short month", () => {
    expect(iso(nthPayment("2027-01-31", BillingCycle.Monthly, 1))).toBe("2027-02-28");
    expect(iso(nthPayment("2027-01-31", BillingCycle.Monthly, 2))).toBe("2027-03-31");
  });

  it("should step weeks, 28 days and years", () => {
    expect(iso(nthPayment("2026-12-29", BillingCycle.Weekly, 1))).toBe("2027-01-05");
    expect(iso(nthPayment("2026-12-01", BillingCycle.EveryTwentyEightDays, 1))).toBe("2026-12-29");
    expect(iso(nthPayment("2024-02-29", BillingCycle.Yearly, 1))).toBe("2025-02-28");
  });
});

describe("getUpcomingPayments", () => {
  it("should list every payment in the 30 days (1-30 Dec), repeats included, in date order", () => {
    const payments = getUpcomingPayments(
      [
        sub({ id: 1, nextBillingDate: "2026-12-20" }),
        sub({ id: 2, billingCycle: BillingCycle.Weekly, nextBillingDate: "2026-12-03" }),
        sub({ id: 3, billingCycle: BillingCycle.Yearly, nextBillingDate: "2027-06-01" }),
      ],
      30,
      at("2026-12-01"),
    );
    expect(payments.map((p) => `${p.sub.id}@${iso(p.day)}`)).toEqual([
      "2@2026-12-03",
      "2@2026-12-10",
      "2@2026-12-17",
      "1@2026-12-20",
      "2@2026-12-24",
    ]);
  });

  it("should include today and leave out the day the window ends", () => {
    const payments = getUpcomingPayments(
      [sub({ nextBillingDate: "2026-12-01" })],
      30,
      at("2026-12-01"),
    );
    expect(payments.map((p) => iso(p.day))).toEqual(["2026-12-01"]);
  });
});

describe("countPaymentsSince", () => {
  it("should count the start date as the first payment", () => {
    expect(countPaymentsSince(sub({ startDate: "2026-12-01" }), at("2026-12-01"))).toBe(1);
  });

  it("should count monthly payments up to today", () => {
    expect(countPaymentsSince(sub({ startDate: "2026-01-05" }), at("2026-12-01"))).toBe(11);
  });

  it("should be 0 for a start date in the future or a missing one", () => {
    expect(countPaymentsSince(sub({ startDate: "2027-01-01" }), at("2026-12-01"))).toBe(0);
    expect(countPaymentsSince(sub({ startDate: "" }), at("2026-12-01"))).toBe(0);
  });
});

describe("allocateCells", () => {
  it("should always hand out exactly the total", () => {
    const cells = allocateCells([1, 1, 1], 100);
    expect(cells.reduce((a, b) => a + b, 0)).toBe(100);
    expect(cells).toEqual([34, 33, 33]);
  });

  it("should give nothing to zero values and handle an empty total", () => {
    expect(allocateCells([3, 0, 1], 4)).toEqual([3, 0, 1]);
    expect(allocateCells([0, 0], 10)).toEqual([0, 0]);
  });
});

describe("free trials and end dates", () => {
  it("counts payments from the end of the trial", () => {
    // Trial 3–17 Dec, then monthly on the 17th
    const trial = sub({ startDate: "2026-12-03", trialEndsOn: "2026-12-17", nextBillingDate: "2026-12-17" });
    expect(countPaymentsSince(trial, at("2026-12-10"))).toBe(0);
    expect(countPaymentsSince(trial, at("2026-12-17"))).toBe(1);
    expect(countPaymentsSince(trial, at("2027-01-20"))).toBe(2);
  });

  it("counts no payments after the end date", () => {
    // Three payments: 5 Oct, 5 Nov, 5 Dec
    const ending = sub({ startDate: "2026-10-05", endsOn: "2026-12-05" });
    expect(countPaymentsSince(ending, at("2027-03-01"))).toBe(3);
  });

  it("lists no upcoming payments after the end date", () => {
    const weekly = sub({ billingCycle: BillingCycle.Weekly, nextBillingDate: "2026-12-05", endsOn: "2026-12-12" });
    const days = getUpcomingPayments([weekly], 30, at("2026-12-04")).map((p) => iso(p.day));
    expect(days).toEqual(["2026-12-05", "2026-12-12"]);
  });

  it("knows when a trial is still running", () => {
    expect(isInTrial({ trialEndsOn: "2026-12-17" }, at("2026-12-16"))).toBe(true);
    expect(isInTrial({ trialEndsOn: "2026-12-17" }, at("2026-12-17"))).toBe(false);
    expect(isInTrial({ trialEndsOn: null }, at("2026-12-16"))).toBe(false);
  });
});
