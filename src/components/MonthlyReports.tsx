import { useState } from "react";
import { useServerFn } from "@/lib/serverFn";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { getMonthlyReport } from "@/lib/punch.functions";
import { countPaidLeaveDays, formatTime, paidHolidayDates } from "@/lib/domain";
import { downloadCsv } from "@/lib/csv";
import { Button, Card, Input } from "@/components/ui";

type Kind = "summary" | "daily" | "payroll";
const hours = (a: string | null, b: string | null) => (a && b ? ((new Date(b).getTime() - new Date(a).getTime()) / 3600000).toFixed(2) : "");

export function MonthlyReports() {
  const reportFn = useServerFn(getMonthlyReport);
  const [month, setMonth] = useState(() => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" }).slice(0, 7));
  const [busy, setBusy] = useState<Kind | "">("");

  async function run(kind: Kind) {
    if (!month) { toast.error("Choose a month"); return; }
    setBusy(kind);
    try {
      const r = await reportFn({ data: { month } });
      const next = new Date(`${r.period}T00:00:00Z`); next.setUTCMonth(next.getUTCMonth() + 1);
      const end = next.toISOString().slice(0, 10), name = (id: string) => r.staff.find((s) => s.user_id === id)?.name ?? "Staff";
      const file = `punch-${r.business_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${kind}-${month}.csv`;
      if (kind === "summary") {
        downloadCsv(file, [["Staff", "Job title", "Status", "Days present", "Late days", "Late minutes", "Paid leave days", "Paid holiday days"], ...r.staff.map((s) => {
          const mine = r.attendance.filter((a) => a.user_id === s.user_id);
          const ranges = r.leaves.filter((l) => l.user_id === s.user_id && l.is_paid).map((l) => ({ startDate: l.start_date, endDate: l.end_date }));
          const leave = countPaidLeaveDays(mine.map((a) => a.work_date), ranges, r.period, end);
          const holidays = paidHolidayDates({ holidays: r.holidays, period: r.period, end, worked: mine.map((a) => a.work_date), leaves: ranges, joined: s.joined }).length;
          return [s.name, s.job_title, s.status === "inactive" ? "Inactive" : "Active", mine.length, mine.filter((a) => a.is_late).length, mine.reduce((sum, a) => sum + Number(a.late_minutes ?? 0), 0), leave, holidays];
        })]);
      } else if (kind === "daily") {
        downloadCsv(file, [["Date", "Staff", "Punch in", "Punch out", "Hours", "Late minutes", "Method", "Edited by owner"], ...r.attendance.map((a) => [a.work_date, name(a.user_id), formatTime(a.punch_in), formatTime(a.punch_out), hours(a.punch_in, a.punch_out), Number(a.late_minutes ?? 0), a.method, (a as { edited?: boolean }).edited ? "Yes" : "No"])]);
      } else {
        if (!r.payroll.length) { toast.error("No payroll for this month yet. Open Salary and calculate it first."); return; }
        downloadCsv(file, [["Staff", "Days present", "Paid leave & holiday days", "Daily wage", "Base", "OT", "Bonus", "Deductions", "Total", "Status"], ...r.payroll.map((p) => [name(p.user_id), p.present_days, p.paid_leave_days, Number(p.daily_wage), Number(p.base_amount), Number(p.ot_amount), Number(p.bonus), Number(p.deductions), Number(p.total_amount), p.status])]);
      }
      toast.success("Report downloaded");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not create the report"); } finally { setBusy(""); }
  }

  return <Card className="flex flex-col gap-3">
    <div><h2 className="headline text-xl">Monthly reports</h2><p className="text-sm text-muted-foreground">Download as CSV. Opens in Excel or Google Sheets, ready to share with your accountant.</p></div>
    <div className="grid gap-3 sm:grid-cols-[auto_1fr_1fr_1fr] sm:items-center">
      <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Report month" />
      <Button type="button" variant="secondary" icon={Download} loading={busy === "summary"} onClick={() => void run("summary")}>Attendance summary</Button>
      <Button type="button" variant="secondary" icon={Download} loading={busy === "daily"} onClick={() => void run("daily")}>Daily punches</Button>
      <Button type="button" variant="secondary" icon={Download} loading={busy === "payroll"} onClick={() => void run("payroll")}>Payroll summary</Button>
    </div>
  </Card>;
}
