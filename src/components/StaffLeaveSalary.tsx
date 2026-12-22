import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/serverFn";
import { CalendarCheck2, CalendarDays, CheckCircle2, CircleDollarSign, Download, EyeOff, FileText, LockKeyhole, Send, ShieldCheck, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { requestLeave } from "@/lib/punch.functions";
import { colomboToday, formatMoney, type Business, type LeaveRequest } from "@/lib/domain";
import { staffDataQueryOptions } from "@/lib/queries";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";

function leaveDays(leave: LeaveRequest) {
  return Math.floor((new Date(`${leave.end_date}T00:00:00Z`).getTime() - new Date(`${leave.start_date}T00:00:00Z`).getTime()) / 86400000) + 1;
}

export function StaffLeavePage() {
  const { data } = useSuspenseQuery(staffDataQueryOptions);
  const queryClient = useQueryClient();
  const requestFn = useServerFn(requestLeave);
  const [form, setForm] = useState({ leaveType: "annual", startDate: colomboToday(), endDate: colomboToday(), reason: "" });
  const [saving, setSaving] = useState(false);
  const allowances = { annual: data.business.annual_leave_days, casual: data.business.casual_leave_days, sick: data.business.sick_leave_days };
  const year = colomboToday().slice(0, 4);
  const used = (type: keyof typeof allowances) => data.leaves.filter((leave) => leave.leave_type === type && leave.status === "approved" && leave.start_date.startsWith(year)).reduce((sum, leave) => sum + leaveDays(leave), 0);

  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true);
    try { await requestFn({ data: { businessId: data.business.id, ...form, leaveType: form.leaveType as "annual" } }); await queryClient.invalidateQueries({ queryKey: ["staff-data"] }); setForm({ ...form, reason: "" }); toast.success("Leave sent to your Owner"); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not request leave"); } finally { setSaving(false); }
  }
  return <div className="page-wrap page-stack animate-enter"><PageHeader title="Leave & Balance" subtitle="Your private leave hub • Owner decisions appear here" />
    <div className="grid grid-cols-3 gap-3">{(Object.keys(allowances) as Array<keyof typeof allowances>).map((type) => <Card key={type} className="p-4"><p className="label capitalize text-muted-foreground">{type}</p><p className="number headline mt-2 text-2xl">{Math.max(0, allowances[type] - used(type))}<span className="text-sm text-muted-foreground">/{allowances[type]}</span></p><p className="mt-1 text-[10px] text-muted-foreground">days left</p></Card>)}</div>
    <div className="grid items-start gap-5 lg:grid-cols-2"><Card><div className="mb-5 flex items-center gap-2"><CalendarCheck2 className="size-5 text-primary" /><h2 className="headline text-xl">Request Time Off</h2></div><form onSubmit={submit} className="space-y-4"><Field label="Leave Type"><Select value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}><option value="annual">Annual Leave</option><option value="casual">Casual Leave</option><option value="sick">Sick Leave</option></Select></Field><div className="grid grid-cols-2 gap-3"><Field label="From"><Input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field><Field label="To"><Input type="date" min={form.startDate} required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></Field></div><Field label="Reason (optional)"><Textarea value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Tell your Owner why you need leave" /></Field><Button type="submit" full loading={saving} icon={Send}>Submit leave request</Button></form></Card>
      <Card><h2 className="headline mb-4 text-xl">My Leave Timeline</h2>{data.leaves.length ? <div className="space-y-3">{data.leaves.map((leave) => <article key={leave.id} className="surface-row p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-bold capitalize">{leave.leave_type} Leave</p><p className="mt-1 text-xs text-muted-foreground">{leave.start_date} – {leave.end_date} • {leaveDays(leave)} days</p></div><Badge tone={leave.status === "approved" ? "success" : leave.status === "rejected" ? "danger" : "warning"}>{leave.status}</Badge></div>{leave.status === "approved" ? <p className="mt-2 text-xs font-semibold text-success-text">{leave.is_paid ? "Paid" : "Unpaid"} • No punch needed on approved dates</p> : null}</article>)}</div> : <EmptyState icon={CalendarDays} title="No leave requests" description="Send your first request using the form. Your Owner will be notified in their Leave Inbox." />}</Card></div>
  </div>;
}

export function StaffSalaryPage() {
  const { data } = useSuspenseQuery(staffDataQueryOptions);
  const [selectedId, setSelectedId] = useState(data.payroll[0]?.id ?? "");
  const selected = data.payroll.find((entry) => entry.id === selectedId) ?? data.payroll[0];
  return <div className="page-wrap page-stack animate-enter"><div className="grid min-w-0 gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"><PageHeader title="My Salary Slip" subtitle={`${data.business.name} • Private to you`} />{selected ? <Select className="min-w-0 sm:w-40" aria-label="Salary period" value={selected.id} onChange={(e) => setSelectedId(e.target.value)}>{data.payroll.map((entry) => <option key={entry.id} value={entry.id}>{entry.period.slice(0, 7)}</option>)}</Select> : null}</div>
    <div className="surface-row flex items-start gap-3 p-4"><EyeOff className="mt-0.5 size-5 shrink-0 text-primary" /><p className="text-sm text-muted-foreground">Only you and your Owner can see your released salary. Other staff cannot see it.</p></div>
    {selected ? <><Card className="relative overflow-hidden"><div className="absolute inset-0 -z-10 bg-primary/5" /><div className="flex items-center justify-between"><div className="flex size-12 items-center justify-center rounded-full bg-success-bg text-success-text"><CheckCircle2 className="size-6" /></div><Badge tone="success"><ShieldCheck className="size-3.5" />Released by Owner</Badge></div><p className="label mt-6 text-muted-foreground">Net Salary • {selected.period.slice(0, 7)}</p><p className="number headline mt-2 text-4xl text-primary">{formatMoney(selected.total_amount)}</p><p className="mt-2 text-xs text-muted-foreground">Released {selected.released_at ? new Date(selected.released_at).toLocaleDateString("en-GB") : ""}</p></Card>
      <Card><h2 className="headline mb-5 text-xl">Pay Breakdown</h2><dl className="space-y-3 text-sm">{[["Present days", `${selected.present_days} days`], ["Approved paid leave", `${selected.paid_leave_days} days`], ["Daily wage", formatMoney(selected.daily_wage)], ["Base amount", formatMoney(selected.base_amount)], [`OT (${selected.ot_hours}h)`, `+ ${formatMoney(selected.ot_amount)}`], ["Bonus", `+ ${formatMoney(selected.bonus)}`], ["Advance / deductions", `− ${formatMoney(selected.deductions)}`]].map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-3 border-b border-glass-border pb-3 last:border-0"><dt className="text-muted-foreground">{label}</dt><dd className="number break-words text-right font-bold">{value}</dd></div>)}<div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 pt-2 text-lg font-extrabold"><dt>Total</dt><dd className="number break-words text-right text-primary">{formatMoney(selected.total_amount)}</dd></div></dl><Button className="mt-5 w-full sm:w-auto" variant="secondary" icon={Download} onClick={() => window.print()}>Print / Save Slip</Button></Card></> : <Card className="flex flex-col items-center py-10 text-center"><div className="flex size-14 items-center justify-center rounded-full bg-primary-container text-on-primary-container"><LockKeyhole className="size-7" /></div><h2 className="headline mt-5 text-2xl">Salary Locked</h2><p className="mt-2 max-w-sm body-copy text-muted-foreground">Your slip unlocks here after your Owner calculates and releases your salary. You never see anyone else’s payroll.</p><Badge className="mt-5"><WalletCards className="size-3.5" />Private payroll</Badge></Card>}
  </div>;
}
