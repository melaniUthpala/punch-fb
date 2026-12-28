import { describe, expect, it } from "vitest";
import { dayStatus, paidHolidayDates } from "@/lib/domain";

const business = { closed_days: [0], holidays: [{ date: "2026-12-25", name: "Christmas", paid: true }, { date: "2026-12-26", name: "Boxing", paid: false }] };

describe("days off and holidays", () => {
  it("treats every day as a working day by default", () => {
    expect(dayStatus({}, "2026-12-27").off).toBe(false);
  });
  it("detects weekly closed days and holidays", () => {
    expect(dayStatus(business, "2026-12-27")).toMatchObject({ off: true, label: "Weekly day off", paid: false }); // Sunday
    expect(dayStatus(business, "2026-12-25")).toMatchObject({ off: true, label: "Christmas", paid: true });
    expect(dayStatus(business, "2026-12-28").off).toBe(false);
  });
  it("pays a paid holiday once (1x) only when not worked, not on paid leave and after joining", () => {
    const base = { holidays: business.holidays, period: "2026-12-01", end: "2027-01-01", worked: [] as string[], leaves: [] as Array<{ startDate: string; endDate: string }>, joined: "2026-01-01" };
    expect(paidHolidayDates(base)).toEqual(["2026-12-25"]); // unpaid holiday is not paid
    expect(paidHolidayDates({ ...base, worked: ["2026-12-25"] })).toEqual([]); // already paid as a worked day
    expect(paidHolidayDates({ ...base, leaves: [{ startDate: "2026-12-24", endDate: "2026-12-26" }] })).toEqual([]); // already covered by paid leave
    expect(paidHolidayDates({ ...base, joined: "2026-12-26" })).toEqual([]); // joined after the holiday
  });
});
