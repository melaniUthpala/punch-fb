import type { Tables } from "@/integrations/firebase/types";
import {
  BriefcaseBusiness,
  Building2,
  CakeSlice,
  CarFront,
  Factory,
  Hotel,
  Pill,
  Scissors,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";

export type Business = Tables<"businesses">;
export type Profile = Tables<"profiles">;
export type StaffMember = Tables<"staff_members">;
export type StaffInvite = Tables<"staff_invites">;
export type AttendanceRecord = Tables<"attendance_records">;
export type LeaveRequest = Tables<"leave_requests">;
export type PayrollEntry = Tables<"payroll_entries">;

export type BusinessType = Business["business_type"];
export type Workspace = {
  profile: Profile;
  role: "owner" | "staff" | "admin" | null;
  business: Business | null;
  membership: StaffMember | null;
};
export type StaffWithProfile = StaffMember & { profile: Profile };

export const BUSINESS_TYPES: Array<{
  value: BusinessType;
  label: string;
  icon: LucideIcon;
  staffLabel: string;
}> = [
  { value: "shop", label: "Shop", icon: ShoppingBag, staffLabel: "Team Member" },
  { value: "salon", label: "Salon", icon: Scissors, staffLabel: "Stylist" },
  { value: "garage", label: "Garage", icon: CarFront, staffLabel: "Technician" },
  { value: "hotel", label: "Hotel", icon: Hotel, staffLabel: "Team Member" },
  { value: "bakery", label: "Bakery", icon: CakeSlice, staffLabel: "Baker" },
  { value: "pharmacy", label: "Pharmacy", icon: Pill, staffLabel: "Team Member" },
  { value: "factory", label: "Factory", icon: Factory, staffLabel: "Operator" },
  { value: "other", label: "Other", icon: BriefcaseBusiness, staffLabel: "Staff Member" },
];

export function businessTypeConfig(business: Pick<Business, "business_type" | "custom_business_type"> | null) {
  const config = BUSINESS_TYPES.find((item) => item.value === business?.business_type) ?? BUSINESS_TYPES[0]!;
  return {
    ...config,
    label: business?.business_type === "other" && business.custom_business_type
      ? business.custom_business_type
      : config.label,
    icon: business ? config.icon : Building2,
  };
}

export function businessQrCode(business: Pick<Business, "name" | "join_code">) {
  const slug = business.name.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "BUSINESS";
  return `PUNCH-${slug}-${business.join_code}`;
}

export function isBusinessLogoPath(businessId: string, path: string | null) {
  if (path === null) return true;
  const [folder, filename, ...rest] = path.split("/");
  return folder === businessId && Boolean(filename) && filename !== "." && filename !== ".." && rest.length === 0;
}

export function getLateStatus(time: string, startTime: string, graceMinutes: number) {
  const [hour = 0, minute = 0] = time.split(":").map(Number);
  const [startHour = 0, startMinute = 0] = startTime.split(":").map(Number);
  const difference = hour * 60 + minute - startHour * 60 - startMinute;
  return { isLate: difference > graceMinutes, lateMinutes: difference > graceMinutes ? difference : 0 };
}

export function calculateSalary(input: {
  presentDays: number;
  paidLeaveDays: number;
  dailyWage: number;
  otAmount: number;
  bonus: number;
  deductions: number;
}) {
  const base = (input.presentDays + input.paidLeaveDays) * input.dailyWage;
  return { base, total: base + input.otAmount + input.bonus - input.deductions };
}

export function countPaidLeaveDays(
  attendanceDates: string[],
  leaves: Array<{ startDate: string; endDate: string }>,
  period: string,
  nextPeriod: string,
) {
  const workedDates = new Set(attendanceDates);
  const leaveDates = new Set<string>();
  for (const leave of leaves) {
    const cursor = new Date(`${leave.startDate}T00:00:00Z`);
    const last = new Date(`${leave.endDate}T00:00:00Z`);
    while (cursor <= last) {
      const date = cursor.toISOString().slice(0, 10);
      if (date >= period && date < nextPeriod && !workedDates.has(date)) leaveDates.add(date);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }
  return leaveDates.size;
}

export function colomboToday() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function currentMonth() {
  return colomboToday().slice(0, 7);
}

export function formatMoney(value: number | string) {
  return `Rs. ${Number(value).toLocaleString("en-LK", { maximumFractionDigits: 2 })}`;
}

export function formatTime(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString("en-LK", {
    timeZone: "Asia/Colombo",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatShiftTime(value: string) {
  const [hour = "0", minute = "00"] = value.split(":");
  const hours = Number(hour);
  return `${hours % 12 || 12}.${minute} ${hours < 12 ? "AM" : "PM"}`;
}

export function initials(name: string) {
  return name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

export function monthStart(month: string) {
  return `${month}-01`;
}

// ---------- Days off & holidays (all optional: by default every day is a working day) ----------
export type Holiday = { date: string; name: string; paid: boolean };
type OffFields = { closed_days?: number[] | null; holidays?: Holiday[] | null };
export const closedDaysOf = (business: unknown): number[] => (business as OffFields).closed_days ?? [];
export const holidaysOf = (business: unknown): Holiday[] => (business as OffFields).holidays ?? [];

export function dayStatus(business: unknown, date: string): { off: boolean; label: string; paid: boolean } {
  const holiday = holidaysOf(business).find((item) => item.date === date);
  if (holiday) return { off: true, label: holiday.name, paid: holiday.paid };
  if (closedDaysOf(business).includes(new Date(`${date}T00:00:00Z`).getUTCDay())) return { off: true, label: "Weekly day off", paid: false };
  return { off: false, label: "", paid: false };
}

// Paid holidays (1x wage) the person did not work and was not already covered by an approved paid leave.
export function paidHolidayDates(input: { holidays: Holiday[]; period: string; end: string; worked: string[]; leaves: Array<{ startDate: string; endDate: string }>; joined: string }) {
  return input.holidays
    .filter((h) => h.paid && h.date >= input.period && h.date < input.end && h.date >= input.joined && !input.worked.includes(h.date) && !input.leaves.some((l) => l.startDate <= h.date && h.date <= l.endDate))
    .map((h) => h.date);
}
