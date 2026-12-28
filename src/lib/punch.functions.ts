import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type WhereFilterOp } from "firebase/firestore";
import { currentUser, db } from "@/integrations/firebase/client";
import { businessQrCode, holidaysOf, paidHolidayDates, type Holiday, calculateSalary, colomboToday, countPaidLeaveDays, getLateStatus, isBusinessLogoPath, monthStart, type AttendanceRecord, type Business, type LeaveRequest, type PayrollEntry, type Profile, type StaffInvite, type StaffMember, type StaffWithProfile, type Workspace } from "@/lib/domain";

// All data lives in Firestore. Collection/field names mirror the original tables so the UI is unchanged.
// Security is enforced by firestore.rules (there is no server in the free Firebase plan).
type In<T> = { data: T };
type Lookup = { business_id: string; business_name: string; job_title: string | null; full_name: string | null; phone: string | null; daily_wage: number; kind: "general" | "invite" };
const now = () => new Date().toISOString();
const rid = () => crypto.randomUUID();
const token = () => crypto.randomUUID().replace(/-/g, "");
async function me() { const u = await currentUser(); if (!u) throw new Error("Please sign in again"); return u.uid; }
async function one<T>(col: string, id: string) { const s = await getDoc(doc(db, col, id)); return s.exists() ? (s.data() as T) : null; }
async function list<T>(col: string, ...f: Array<[string, WhereFilterOp, unknown]>) {
  return (await getDocs(query(collection(db, col), ...f.map(([a, b, c]) => where(a, b, c))))).docs.map((d) => d.data() as T);
}
const newest = <T extends { created_at: string }>(rows: T[], n: number) => [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, n);
const blankProfile = (id: string): Profile => ({ id, email: "", full_name: "Staff", phone: null, avatar_url: null, created_at: "", updated_at: "" });
async function ownerBusiness(uid: string) { const [b] = await list<Business>("businesses", ["owner_id", "==", uid]); return b ?? null; }
const isOffline = (e: unknown) => (e as { code?: string }).code === "unavailable";
// Reading a document that is not on the device while offline fails; treat that as "no record yet".
async function oneOffline<T>(col: string, id: string) { try { return await one<T>(col, id); } catch (e) { if (isOffline(e)) return null; throw e; } }
// Waits for the server for a moment; if the phone is offline the write stays queued and syncs later.
async function settle(write: Promise<unknown>): Promise<"synced" | "queued"> {
  const wait = new Promise<"queued">((resolve) => setTimeout(() => resolve("queued"), 2500));
  const result = await Promise.race([write.then(() => "synced" as const), wait]);
  if (result === "queued") write.catch(() => undefined);
  return result;
}
function meters(a: number, b: number, c: number, d: number) {
  const r = (x: number) => (x * Math.PI) / 180, h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return Math.round(12742000 * Math.asin(Math.sqrt(h)));
}

type BusinessInput = { name: string; businessType: string; customBusinessType: string; startTime: string; endTime: string; lateGraceMinutes: number; gpsEnabled: boolean; qrEnabled: boolean; latitude: number; longitude: number };

export async function getWorkspace(): Promise<Workspace> {
  const uid = await me();
  const profile = await one<Profile>("profiles", uid);
  if (!profile) throw new Error("Profile not found. Please register again.");
  const signedIn = await currentUser();
  if (signedIn?.email && signedIn.email !== profile.email) { // keep the stored email in step after a verified email change
    await updateDoc(doc(db, "profiles", uid), { email: signedIn.email, updated_at: now() }).catch(() => undefined);
    profile.email = signedIn.email;
  }
  const roleRow = await one<{ role: Workspace["role"] }>("user_roles", uid);
  const membership = await one<StaffMember>("staff_members", uid);
  let business = await ownerBusiness(uid);
  if (!business && membership) business = await one<Business>("businesses", membership.business_id);
  return { profile, role: roleRow?.role ?? null, business, membership };
}

export async function createBusiness({ data }: In<BusinessInput>) {
  const uid = await me(), id = rid(), t = now(), join_code = token().slice(0, 6).toUpperCase();
  const b: Business = {
    id, owner_id: uid, name: data.name, business_type: data.businessType, custom_business_type: data.customBusinessType || null,
    start_time: data.startTime, end_time: data.endTime, late_grace_minutes: data.lateGraceMinutes, gps_enabled: data.gpsEnabled, qr_enabled: data.qrEnabled,
    latitude: data.gpsEnabled ? data.latitude : null, longitude: data.gpsEnabled ? data.longitude : null, join_code, location_radius_m: 100,
    annual_leave_days: 14, casual_leave_days: 7, sick_leave_days: 7, currency: "LKR", subscription_plan: "free", logo_url: null, created_at: t, updated_at: t,
  };
  const batch = writeBatch(db);
  batch.set(doc(db, "businesses", id), b);
  batch.set(doc(db, "user_roles", uid), { id: uid, user_id: uid, role: "owner", business_id: id, created_at: t });
  batch.set(doc(db, "workplace_lookup", join_code), { business_id: id, business_name: data.name, job_title: null, full_name: null, phone: null, daily_wage: 0, kind: "general" });
  await batch.commit();
  return { id };
}

export async function joinWorkplace({ data }: In<{ code: string }>) {
  const uid = await me(), code = data.code.trim();
  const existing = await one<StaffMember>("staff_members", uid);
  if (existing) return existing;
  let key = code, look = await one<Lookup>("workplace_lookup", key);
  if (!look) { key = code.toUpperCase(); look = await one<Lookup>("workplace_lookup", key); }
  if (!look) throw new Error("Invalid workplace code or invite link");
  const t = now();
  const member = { id: uid, business_id: look.business_id, user_id: uid, status: "pending", daily_wage: look.daily_wage ?? 0, job_title: look.job_title ?? "Staff", approved_by: null, approved_at: null, created_at: t, updated_at: t, lookup_code: key, invite_id: look.kind === "invite" ? key : null };
  const batch = writeBatch(db);
  batch.set(doc(db, "staff_members", uid), member);
  batch.set(doc(db, "user_roles", uid), { id: uid, user_id: uid, role: "staff", created_at: t });
  await batch.commit();
  return member as unknown as StaffMember;
}

export async function getOwnerData() {
  const uid = await me(), business = await ownerBusiness(uid);
  if (!business) throw new Error("Create your business first");
  const bid = business.id, since = new Date(Date.now() - 120 * 86400000).toISOString().slice(0, 10);
  const [members, invites, attendance, leaves, payroll] = await Promise.all([
    list<StaffMember>("staff_members", ["business_id", "==", bid]), list<StaffInvite>("staff_invites", ["business_id", "==", bid]),
    list<AttendanceRecord>("attendance_records", ["business_id", "==", bid]), list<LeaveRequest>("leave_requests", ["business_id", "==", bid]),
    list<PayrollEntry>("payroll_entries", ["business_id", "==", bid]),
  ]);
  const profiles = await Promise.all(members.map((m) => one<Profile>("profiles", m.user_id)));
  const staff: StaffWithProfile[] = members.map((m, i) => ({ ...m, profile: profiles[i] ?? blankProfile(m.user_id) }));
  return {
    business, staff: newest(staff, 200), invites: newest(invites, 100),
    attendance: attendance.filter((r) => r.work_date >= since).sort((a, b) => b.work_date.localeCompare(a.work_date)).slice(0, 500),
    leaves: newest(leaves, 200), payroll: [...payroll].sort((a, b) => b.period.localeCompare(a.period)).slice(0, 200), today: colomboToday(),
  };
}

export async function getStaffData() {
  const uid = await me(), membership = await one<StaffMember>("staff_members", uid);
  if (!membership || membership.status !== "approved") throw new Error("Owner approval is required");
  const business = await one<Business>("businesses", membership.business_id);
  if (!business) throw new Error("Business not found");
  const [attendance, leaves, payroll] = await Promise.all([
    list<AttendanceRecord>("attendance_records", ["user_id", "==", uid]), list<LeaveRequest>("leave_requests", ["user_id", "==", uid]),
    list<PayrollEntry>("payroll_entries", ["user_id", "==", uid], ["status", "==", "released"]),
  ]);
  return {
    business, membership, attendance: [...attendance].sort((a, b) => b.work_date.localeCompare(a.work_date)).slice(0, 120),
    leaves: newest(leaves, 100), payroll: [...payroll].sort((a, b) => b.period.localeCompare(a.period)).slice(0, 24), today: colomboToday(),
  };
}

export async function createStaffInvite({ data }: In<{ businessId: string; fullName: string; phone: string; jobTitle: string; dailyWage: number }>) {
  await me();
  const business = await one<Business>("businesses", data.businessId);
  if (!business) throw new Error("Business not found");
  const id = token(), invite: StaffInvite = { id, business_id: data.businessId, full_name: data.fullName, phone: data.phone || null, job_title: data.jobTitle, daily_wage: data.dailyWage, invite_token: id, status: "open", created_at: now() };
  const batch = writeBatch(db);
  batch.set(doc(db, "staff_invites", id), invite);
  batch.set(doc(db, "workplace_lookup", id), { business_id: data.businessId, business_name: business.name, job_title: data.jobTitle, full_name: data.fullName, phone: data.phone || null, daily_wage: data.dailyWage, kind: "invite" });
  await batch.commit();
  return invite;
}

export async function reviewStaff({ data }: In<{ memberId: string; status: "approved" | "rejected"; dailyWage: number; jobTitle: string }>) {
  const uid = await me(), ref = doc(db, "staff_members", data.memberId), before = await one<StaffMember & { invite_id?: string | null }>("staff_members", data.memberId);
  if (!before) throw new Error("Staff member not found");
  await updateDoc(ref, { status: data.status, daily_wage: data.dailyWage, job_title: data.jobTitle, approved_by: uid, approved_at: now(), updated_at: now() });
  if (before.invite_id) await updateDoc(doc(db, "staff_invites", before.invite_id), { status: "accepted" }).catch(() => undefined);
  return (await one<StaffMember>("staff_members", data.memberId))!;
}

export async function saveBusinessSettings({ data }: In<BusinessInput & { businessId: string; annualLeaveDays: number; casualLeaveDays: number; sickLeaveDays: number; locationRadiusM: number }>) {
  await me();
  const ref = doc(db, "businesses", data.businessId);
  await updateDoc(ref, {
    name: data.name, business_type: data.businessType, custom_business_type: data.customBusinessType || null, start_time: data.startTime, end_time: data.endTime,
    late_grace_minutes: data.lateGraceMinutes, gps_enabled: data.gpsEnabled, qr_enabled: data.qrEnabled, latitude: data.gpsEnabled ? data.latitude : null,
    longitude: data.gpsEnabled ? data.longitude : null, annual_leave_days: data.annualLeaveDays, casual_leave_days: data.casualLeaveDays,
    sick_leave_days: data.sickLeaveDays, location_radius_m: data.locationRadiusM, updated_at: now(),
  });
  await updateDoc(doc(db, "workplace_lookup", (await one<Business>("businesses", data.businessId))!.join_code), { business_name: data.name }).catch(() => undefined);
  return (await one<Business>("businesses", data.businessId))!;
}

export async function updateBusinessLogo({ data }: In<{ businessId: string; logoUrl: string | null }>) {
  await me();
  if (!isBusinessLogoPath(data.businessId, data.logoUrl)) throw new Error("Invalid business logo path");
  await updateDoc(doc(db, "businesses", data.businessId), { logo_url: data.logoUrl, updated_at: now() });
  return (await one<Business>("businesses", data.businessId))!;
}

export async function punchAttendance({ data }: In<{ action: "in" | "out"; latitude: number; longitude: number; method: "GPS" | "QR" | "MANUAL"; qrCode: string }>) {
  const uid = await me(), member = await one<StaffMember>("staff_members", uid);
  if (!member || member.status !== "approved") throw new Error("Owner approval is required");
  const b = await one<Business>("businesses", member.business_id);
  if (!b) throw new Error("Business not found");
  if (data.method === "MANUAL") throw new Error("Manual punch is not allowed");
  if (data.method === "GPS") {
    if (!b.gps_enabled) throw new Error("GPS punch is turned off. Use the QR code.");
    if (b.latitude !== null && b.longitude !== null) {
      const d = meters(data.latitude, data.longitude, b.latitude, b.longitude);
      if (d > b.location_radius_m) throw new Error(`You are ${d}m away. Go to ${b.name} to punch.`);
    }
  } else {
    if (!b.qr_enabled) throw new Error("QR punch is turned off");
    if (data.qrCode.trim() !== businessQrCode(b)) throw new Error("This QR code does not belong to your workplace");
  }
  const work_date = colomboToday(), id = `${uid}_${work_date}`, ref = doc(db, "attendance_records", id), existing = await oneOffline<AttendanceRecord>("attendance_records", id);
  if (data.action === "in") {
    if (existing) throw new Error("You already punched in today");
    const time = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit", hour12: false });
    const late = getLateStatus(time, b.start_time, b.late_grace_minutes);
    const row = { id, business_id: b.id, user_id: uid, work_date, month: work_date.slice(0, 7), punch_in: now(), punch_out: null, method: data.method, is_late: late.isLate, late_minutes: late.lateMinutes, latitude: data.latitude, longitude: data.longitude, created_at: now(), server_ts: serverTimestamp() };
    const state = await settle(setDoc(ref, row));
    return { ...row, queued: state === "queued" } as unknown as AttendanceRecord & { queued: boolean };
  }
  if (!existing) throw new Error("Punch in first");
  if (existing.punch_out) throw new Error("You already punched out today");
  const punch_out = now();
  const state = await settle(updateDoc(ref, { punch_out }));
  return { ...existing, punch_out, queued: state === "queued" };
}

export async function requestLeave({ data }: In<{ businessId: string; leaveType: "annual" | "casual" | "sick"; startDate: string; endDate: string; reason: string }>) {
  const uid = await me();
  if (data.endDate < data.startDate) throw new Error("End date must be after the start date");
  const row: LeaveRequest = { id: rid(), business_id: data.businessId, user_id: uid, leave_type: data.leaveType, start_date: data.startDate, end_date: data.endDate, reason: data.reason || null, status: "pending", is_paid: true, reviewed_by: null, reviewed_at: null, created_at: now() };
  await setDoc(doc(db, "leave_requests", row.id), row);
  return row;
}

export async function reviewLeave({ data }: In<{ leaveId: string; status: "approved" | "rejected"; isPaid: boolean }>) {
  const uid = await me();
  await updateDoc(doc(db, "leave_requests", data.leaveId), { status: data.status, is_paid: data.isPaid, reviewed_by: uid, reviewed_at: now() });
  return (await one<LeaveRequest>("leave_requests", data.leaveId))!;
}

export async function calculatePayroll({ data }: In<{ month: string }>) {
  const business = await ownerBusiness(await me());
  if (!business) throw new Error("Owner access required");
  const period = monthStart(data.month), next = new Date(`${period}T00:00:00Z`);
  next.setUTCMonth(next.getUTCMonth() + 1);
  const end = next.toISOString().slice(0, 10), bid = business.id;
  const [members, attendance, allLeaves, existing] = await Promise.all([
    list<StaffMember>("staff_members", ["business_id", "==", bid]), list<AttendanceRecord>("attendance_records", ["business_id", "==", bid], ["month", "==", data.month]),
    list<LeaveRequest>("leave_requests", ["business_id", "==", bid]), list<PayrollEntry>("payroll_entries", ["business_id", "==", bid], ["period", "==", period]),
  ]);
  const leaves = allLeaves.filter((l) => l.status === "approved" && l.is_paid && l.start_date <= end && l.end_date >= period);
  const rows = members.filter((m) => m.status === "approved" || (m.status === "inactive" && attendance.some((r) => r.user_id === m.user_id))).map((m) => {
    const mine = attendance.filter((r) => r.user_id === m.user_id), previous = existing.find((r) => r.user_id === m.user_id);
    if (previous?.status === "released") return previous;
    const leaveRanges = leaves.filter((l) => l.user_id === m.user_id).map((l) => ({ startDate: l.start_date, endDate: l.end_date }));
    const holidayDays = paidHolidayDates({ holidays: holidaysOf(business), period, end, worked: mine.map((r) => r.work_date), leaves: leaveRanges, joined: m.created_at.slice(0, 10) }).length;
    const paidLeaveDays = countPaidLeaveDays(mine.map((r) => r.work_date), leaveRanges, period, end) + holidayDays;
    const a = calculateSalary({ presentDays: mine.length, paidLeaveDays, dailyWage: Number(m.daily_wage), otAmount: Number(previous?.ot_amount ?? 0), bonus: Number(previous?.bonus ?? 0), deductions: Number(previous?.deductions ?? 0) });
    return { id: `${bid}_${m.user_id}_${period}`, business_id: bid, user_id: m.user_id, period, present_days: mine.length, paid_leave_days: paidLeaveDays, daily_wage: Number(m.daily_wage), base_amount: a.base,
      ot_hours: Number(previous?.ot_hours ?? 0), ot_amount: Number(previous?.ot_amount ?? 0), bonus: Number(previous?.bonus ?? 0), deductions: Number(previous?.deductions ?? 0), total_amount: a.total,
      status: previous?.status ?? "draft", released_at: previous?.released_at ?? null, created_at: previous?.created_at ?? now(), updated_at: now() } as PayrollEntry;
  });
  const batch = writeBatch(db);
  rows.filter((r) => r.status !== "released").forEach((r) => batch.set(doc(db, "payroll_entries", r.id), r));
  await batch.commit();
  return { count: rows.length };
}

export async function updatePayrollEntry({ data }: In<{ entryId: string; dailyWage: number; otHours: number; otAmount: number; bonus: number; deductions: number }>) {
  const entry = await one<PayrollEntry>("payroll_entries", data.entryId);
  if (!entry) throw new Error("Payroll entry not found");
  if (entry.status === "released") throw new Error("Released salary is locked");
  const a = calculateSalary({ presentDays: entry.present_days, paidLeaveDays: entry.paid_leave_days, dailyWage: data.dailyWage, otAmount: data.otAmount, bonus: data.bonus, deductions: data.deductions });
  await updateDoc(doc(db, "payroll_entries", data.entryId), { daily_wage: data.dailyWage, ot_hours: data.otHours, ot_amount: data.otAmount, bonus: data.bonus, deductions: data.deductions, base_amount: a.base, total_amount: a.total, updated_at: now() });
  return (await one<PayrollEntry>("payroll_entries", data.entryId))!;
}

export async function releasePayroll({ data }: In<{ entryId: string }>) {
  await updateDoc(doc(db, "payroll_entries", data.entryId), { status: "released", released_at: now(), updated_at: now() });
  return (await one<PayrollEntry>("payroll_entries", data.entryId))!;
}

export async function updateProfile({ data }: In<{ fullName: string; phone: string; avatarUrl?: string }>) {
  const uid = await me();
  if (data.avatarUrl !== undefined && !data.avatarUrl.startsWith(`${uid}/`)) throw new Error("Invalid profile photo path");
  await updateDoc(doc(db, "profiles", uid), { full_name: data.fullName, phone: data.phone || null, ...(data.avatarUrl !== undefined ? { avatar_url: data.avatarUrl } : {}), updated_at: now() });
  return (await one<Profile>("profiles", uid))!;
}

export async function downloadBackup() {
  const business = await ownerBusiness(await me());
  if (!business) throw new Error("Owner access required");
  const owner = await getOwnerData();
  return { exported_at: now(), business: owner.business, staff: owner.staff, invites: owner.invites, attendance: await list<AttendanceRecord>("attendance_records", ["business_id", "==", business.id]), leaves: owner.leaves, payroll: owner.payroll };
}

// ---------- Attendance corrections + tamper-proof history ----------
export type AuditLog = { id: string; business_id: string; user_id: string; staff_name: string; work_date: string; action: "edit" | "add"; old_punch_in: string | null; old_punch_out: string | null; new_punch_in: string; new_punch_out: string | null; reason: string; changed_by: string; changed_by_name: string; created_at: string };
const colomboIso = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();

export async function correctAttendance({ data }: In<{ userId: string; workDate: string; punchIn: string; punchOut: string; reason: string }>) {
  const uid = await me(), business = await ownerBusiness(uid);
  if (!business) throw new Error("Owner access required");
  const member = await one<StaffMember>("staff_members", data.userId);
  if (!member || member.business_id !== business.id) throw new Error("Staff member not found");
  const reason = data.reason.trim();
  if (reason.length < 3) throw new Error("Please give a reason for the change");
  if (!/^\d{2}:\d{2}$/.test(data.punchIn)) throw new Error("Enter the punch-in time");
  const punch_in = colomboIso(data.workDate, data.punchIn), punch_out = data.punchOut ? colomboIso(data.workDate, data.punchOut) : null;
  if (punch_out && punch_out <= punch_in) throw new Error("Punch-out must be after punch-in");
  const id = `${data.userId}_${data.workDate}`, old = await one<AttendanceRecord>("attendance_records", id);
  const late = getLateStatus(data.punchIn, business.start_time, business.late_grace_minutes);
  const auditId = rid(), t = now(), owner = await one<Profile>("profiles", uid), staff = await one<Profile>("profiles", data.userId);
  const log = { id: auditId, business_id: business.id, user_id: data.userId, staff_name: staff?.full_name ?? "Staff", work_date: data.workDate, action: old ? "edit" : "add", old_punch_in: old?.punch_in ?? null, old_punch_out: old?.punch_out ?? null, new_punch_in: punch_in, new_punch_out: punch_out, reason, changed_by: uid, changed_by_name: owner?.full_name ?? "Owner", created_at: t, server_ts: serverTimestamp() };
  const base = old ?? { id, business_id: business.id, user_id: data.userId, work_date: data.workDate, month: data.workDate.slice(0, 7), method: "MANUAL", latitude: null, longitude: null, created_at: t };
  const batch = writeBatch(db);
  batch.set(doc(db, "audit_logs", auditId), log);
  batch.set(doc(db, "attendance_records", id), { ...base, punch_in, punch_out, is_late: late.isLate, late_minutes: late.lateMinutes, edited: true, last_audit_id: auditId });
  await batch.commit();
  return { ok: true };
}

export async function getAuditLogs() {
  const business = await ownerBusiness(await me());
  if (!business) throw new Error("Owner access required");
  return newest(await list<AuditLog>("audit_logs", ["business_id", "==", business.id]), 60);
}

// ---------- Backup reminder, deactivate staff, monthly reports ----------
export async function markBackupDone() {
  const business = await ownerBusiness(await me());
  if (!business) throw new Error("Owner access required");
  await updateDoc(doc(db, "businesses", business.id), { last_backup_at: now() });
}

export async function setStaffActive({ data }: In<{ memberId: string; active: boolean }>) {
  const business = await ownerBusiness(await me());
  if (!business) throw new Error("Owner access required");
  const member = await one<StaffMember>("staff_members", data.memberId);
  if (!member || member.business_id !== business.id || member.status === "pending" || member.status === "rejected") throw new Error("Staff member not found");
  await updateDoc(doc(db, "staff_members", data.memberId), { status: data.active ? "approved" : "inactive", updated_at: now() });
  return { ok: true };
}

export async function getMonthlyReport({ data }: In<{ month: string }>) {
  const business = await ownerBusiness(await me());
  if (!business) throw new Error("Owner access required");
  const period = monthStart(data.month), bid = business.id;
  const [members, attendance, leaves, payroll] = await Promise.all([
    list<StaffMember>("staff_members", ["business_id", "==", bid]), list<AttendanceRecord>("attendance_records", ["business_id", "==", bid], ["month", "==", data.month]),
    list<LeaveRequest>("leave_requests", ["business_id", "==", bid]), list<PayrollEntry>("payroll_entries", ["business_id", "==", bid], ["period", "==", period]),
  ]);
  const people = members.filter((m) => m.status === "approved" || m.status === "inactive");
  const profiles = await Promise.all(people.map((m) => one<Profile>("profiles", m.user_id)));
  const staff = people.map((m, i) => ({ joined: m.created_at.slice(0, 10), user_id: m.user_id, name: profiles[i]?.full_name ?? "Staff", job_title: m.job_title, daily_wage: Number(m.daily_wage), status: m.status }));
  return { business_name: business.name, holidays: holidaysOf(business), month: data.month, period, staff, attendance: [...attendance].sort((a, b) => a.work_date.localeCompare(b.work_date)), leaves: leaves.filter((l) => l.status === "approved"), payroll };
}

export async function saveOffDays({ data }: In<{ closedDays: number[]; holidays: Holiday[] }>) {
  const business = await ownerBusiness(await me());
  if (!business) throw new Error("Owner access required");
  const closed = [...new Set(data.closedDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
  const holidays = data.holidays.filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h.date) && h.name.trim()).map((h) => ({ date: h.date, name: h.name.trim().slice(0, 60), paid: !!h.paid })).slice(0, 200);
  await updateDoc(doc(db, "businesses", business.id), { closed_days: closed, holidays, updated_at: now() });
  return { ok: true };
}

// ---------- Delete business / delete account (free plan: done step by step from the app) ----------
async function wipeCollection(col: string, businessId: string) {
  const snap = await getDocs(query(collection(db, col), where("business_id", "==", businessId)));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

// Owner: freezes the business, deletes all its data, then the business itself. Staff logins are kept (they just lose the workplace).
export async function deleteBusinessForever() {
  const uid = await me(), business = await ownerBusiness(uid);
  if (!business) throw new Error("There is no business to delete");
  await updateDoc(doc(db, "businesses", business.id), { deleting: true, updated_at: now() });
  const invites = await list<StaffInvite>("staff_invites", ["business_id", "==", business.id]);
  for (const col of ["attendance_records", "leave_requests", "payroll_entries", "audit_logs", "staff_invites", "staff_members"]) await wipeCollection(col, business.id);
  await Promise.all([business.join_code, ...invites.map((i) => i.invite_token)].map((key) => deleteDoc(doc(db, "workplace_lookup", key)).catch(() => undefined)));
  if (business.logo_url) await deleteDoc(doc(db, "files", `business-logos__${business.logo_url.replace(/\//g, "__")}`)).catch(() => undefined);
  const batch = writeBatch(db);
  batch.delete(doc(db, "businesses", business.id));
  batch.delete(doc(db, "user_roles", uid));
  await batch.commit();
  return { ok: true };
}

// Anyone: removes the profile, photo, role and workplace membership. (The login itself is removed afterwards by the app.)
export async function deleteAccountData() {
  const uid = await me(), profile = await one<Profile>("profiles", uid);
  if (profile?.avatar_url) await deleteDoc(doc(db, "files", `avatars__${profile.avatar_url.replace(/\//g, "__")}`)).catch(() => undefined);
  const batch = writeBatch(db);
  batch.delete(doc(db, "staff_members", uid));
  batch.delete(doc(db, "user_roles", uid));
  batch.delete(doc(db, "profiles", uid));
  await batch.commit();
  return { ok: true };
}
