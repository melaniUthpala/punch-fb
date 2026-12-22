import { describe, expect, it } from "vitest";
import { businessQrCode, calculateSalary, countPaidLeaveDays, getLateStatus, isBusinessLogoPath } from "@/lib/domain";

describe("PUNCH business rules", () => {
  it("only accepts a logo inside its own business folder", () => {
    expect(isBusinessLogoPath("business-one", "business-one/logo.png")).toBe(true);
    expect(isBusinessLogoPath("business-one", "business-two/logo.png")).toBe(false);
    expect(isBusinessLogoPath("business-one", "business-one/../logo.png")).toBe(false);
  });

  it("allows an owner to remove a business logo", () => {
    expect(isBusinessLogoPath("business-one", null)).toBe(true);
    expect(isBusinessLogoPath("business-one", "business-one/")).toBe(false);
  });
  it("marks 08:30 on time with the requested 30 minute grace", () => {
    expect(getLateStatus("08:30", "08:00", 30)).toEqual({ isLate: false, lateMinutes: 0 });
  });

  it("marks 08:31 late with the requested 30 minute grace", () => {
    expect(getLateStatus("08:31", "08:00", 30)).toEqual({ isLate: true, lateMinutes: 31 });
  });

  it("uses the actual business name in the QR code", () => {
    expect(businessQrCode({ name: "Perera Stores", join_code: "1234" })).toBe("PUNCH-PERERA-STORES-1234");
    expect(businessQrCode({ name: "Salon Nadee", join_code: "ABC123" })).toBe("PUNCH-SALON-NADEE-ABC123");
  });

  it("does not pay a second paid-leave day when staff already punched that day", () => {
    expect(countPaidLeaveDays(
      ["2026-12-10"],
      [{ startDate: "2026-12-10", endDate: "2026-12-11" }],
      "2026-12-01",
      "2027-01-01",
    )).toBe(1);
  });

  it("includes present days, paid leave, OT, bonus and deductions in salary", () => {
    expect(calculateSalary({ presentDays: 20, paidLeaveDays: 2, dailyWage: 1500, otAmount: 500, bonus: 1000, deductions: 2000 }))
      .toEqual({ base: 33000, total: 32500 });
  });
});
