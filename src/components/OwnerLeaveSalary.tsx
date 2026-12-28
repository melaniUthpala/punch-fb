import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/serverFn";
import { CalendarCheck2, CalendarDays, Check, CheckCheck, CircleDollarSign, EyeOff, FileLock2, LockOpen, RefreshCw, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { calculatePayroll, releasePayroll, reviewLeave, updatePayrollEntry } from "@/lib/punch.functions";
import { currentMonth, formatMoney, type LeaveRequest, type PayrollEntry } from "@/lib/domain";
import { ownerDataQueryOptions } from "@/lib/queries";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select } from "@/components/ui";
import { backend } from "@/integrations/firebase/client";

function daysBetween(start: string, end: string) {
  return Math.floor((new Date(`${end}T00:00:00Z`).getTime() - new Date(`${start}T00:00:00Z`).getTime()) / 86400000) + 1;
}

function LeaveReviewCard({ leave, name, onSaved }: { leave: LeaveRequest; name: string; onSaved: () => Promise<void> }) {
  const reviewFn = useServerFn(reviewLeave);
  const [isPaid, setIsPaid] = useState(leave.is_paid);
  const [saving, setSaving] = useState(false);
  async function review(status: "approved" | "rejected") {
    setSaving(true);
    try { await reviewFn({ data: { leaveId: leave.id, status, isPaid } }); await onSaved(); toast.success(`Leave ${status}`); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not review leave"); } finally { setSaving(false); }
  }
  return <article className="surface-row p-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-extrabold">{name}</h3><p className="mt-1 text-sm capitalize text-muted-foreground">{leave.leave_type} Leave • {leave.start_date} – {leave.end_date} ({daysBetween(leave.start_date, leave.end_date)} days)</p>{leave.reason ? <p className="mt-2 text-sm">“{leave.reason}”</p> : null}</div><Badge tone={leave.status === "approved" ? "success" : leave.status === "rejected" ? "danger" : "warning"}>{leave.status}</Badge></div>
    {leave.status === "pending" ? <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]"><Select aria-label="Leave pay type" value={isPaid ? "paid" : "unpaid"} onChange={(e) => setIsPaid(e.target.value === "paid")}><option value="paid">Paid Leave</option><option value="unpaid">Unpaid Leave</option></Select><Button loading={saving} icon={Check} onClick={() => review("approved")}>Approve</Button><Button variant="danger" icon={X} onClick={() => review("rejected")}>Reject</Button></div> : null}
  </article>;
}

export function OwnerLeavePage() {
  const { data } = useSuspenseQuery(ownerDataQueryOptions);
  const queryClient = useQueryClient();
  const nameFor = (userId: string) => data.staff.find((member) => member.user_id === userId)?.profile.full_name ?? "Former staff";
  const pending = data.leaves.filter((leave) => leave.status === "pending");
  const reviewed = data.leaves.filter((leave) => leave.status !== "pending");
  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ["owner-data"] }); };
  return <div className="page-wrap page-stack animate-enter"><PageHeader title="Leave Inbox" subtitle={`${pending.length} request${pending.length === 1 ? "" : "s"} need your review`} />
    <Card><div className="mb-4 flex items-center gap-2"><CalendarCheck2 className="size-5 text-primary" /><h2 className="headline text-xl">Pending Requests</h2></div>{pending.length ? <div className="space-y-3">{pending.map((leave) => <LeaveReviewCard key={leave.id} leave={leave} name={nameFor(leave.user_id)} onSaved={refresh} />)}</div> : <EmptyState icon={CheckCheck} title="No pending leave" description="New staff leave requests will appear here. Staff see your decision immediately in their Leave screen." />}</Card>
    <Card><h2 className="headline mb-4 text-xl">Leave History</h2>{reviewed.length ? <div className="space-y-3">{reviewed.map((leave) => <LeaveReviewCard key={leave.id} leave={leave} name={nameFor(leave.user_id)} onSaved={refresh} />)}</div> : <EmptyState icon={CalendarDays} title="No reviewed leave yet" description="Approved and rejected requests stay here for payroll reference." />}</Card>
  </div>;
}

function SalaryCard({ entry, name, onSaved }: { entry: PayrollEntry; name: string; onSaved: () => Promise<void> }) {
  const updateFn = useServerFn(updatePayrollEntry);
  const releaseFn = useServerFn(releasePayroll);
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [form, setForm] = useState({ dailyWage: Number(entry.daily_wage), otHours: Number(entry.ot_hours), otAmount: Number(entry.ot_amount), bonus: Number(entry.bonus), deductions: Number(entry.deductions) });
  const [saving, setSaving] = useState(false);
  const total = (entry.present_days + entry.paid_leave_days) * form.dailyWage + form.otAmount + form.bonus - form.deductions;
  async function save() {
    await updateFn({ data: { entryId: entry.id, ...form } });
  }
  async function saveClick() { setSaving(true); try { await save(); await onSaved(); toast.success("Salary calculation saved"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not save salary"); } finally { setSaving(false); } }
  async function confirmRelease() {
    setSaving(true);
    const { error } = await backend.auth.verifyPassword(password);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    setConfirming(false); setPassword("");
    await release();
  }
  async function release() { setSaving(true); try { await save(); await releaseFn({ data: { entryId: entry.id } }); await onSaved(); toast.success(`${name}’s salary released privately`); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not release salary"); } finally { setSaving(false); } }
  return <Card>
    <div className="grid min-w-0 gap-4 sm:grid-cols-[minmax(0,1fr)_auto]"><div className="min-w-0"><h2 className="headline break-words text-xl">{name}</h2><p className="mt-1 text-sm text-muted-foreground">{entry.present_days} worked + {entry.paid_leave_days} paid leave × {formatMoney(form.dailyWage)}</p></div><div className="surface-row flex min-w-0 flex-wrap items-center justify-between gap-2 p-3 sm:block sm:text-right"><p className="number headline break-words text-2xl text-primary">{formatMoney(total)}</p><Badge tone={entry.status === "released" ? "success" : "neutral"}>{entry.status}</Badge></div></div>
    <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5"><Field label="Daily Wage"><Input disabled={entry.status === "released"} type="number" min="0" value={form.dailyWage} onChange={(e) => setForm({ ...form, dailyWage: Number(e.target.value) })} /></Field><Field label="OT Hours"><Input disabled={entry.status === "released"} type="number" min="0" step="0.5" value={form.otHours} onChange={(e) => setForm({ ...form, otHours: Number(e.target.value) })} /></Field><Field label="OT Amount (Rs.)"><Input disabled={entry.status === "released"} type="number" min="0" value={form.otAmount} onChange={(e) => setForm({ ...form, otAmount: Number(e.target.value) })} /></Field><Field label="Bonus (Rs.)"><Input disabled={entry.status === "released"} type="number" min="0" value={form.bonus} onChange={(e) => setForm({ ...form, bonus: Number(e.target.value) })} /></Field><Field label="Advance / Deduction"><Input disabled={entry.status === "released"} type="number" min="0" value={form.deductions} onChange={(e) => setForm({ ...form, deductions: Number(e.target.value) })} /></Field></div>
    {entry.status !== "released" ? <div className="mt-5 flex flex-col gap-3 sm:flex-row"><Button variant="secondary" loading={saving} onClick={saveClick}>Save changes</Button><Button full loading={saving} icon={LockOpen} onClick={() => setConfirming(true)}>Release salary</Button>{confirming ? <Modal title="Confirm salary release" onClose={() => setConfirming(false)}><div className="space-y-4"><p className="text-sm">Releasing makes this salary visible to {name} and locks it. Enter your password to confirm.</p><Field label="Your password"><Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field><div className="flex gap-2"><Button type="button" loading={saving} onClick={() => void confirmRelease()}>Confirm & release</Button><Button type="button" variant="secondary" onClick={() => setConfirming(false)}>Cancel</Button></div></div></Modal> : null}</div> : <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-success-text"><ShieldCheck className="size-4" />Visible only to you and this staff member.</p>}
  </Card>;
}

export function OwnerSalaryPage() {
  const { data } = useSuspenseQuery(ownerDataQueryOptions);
  const queryClient = useQueryClient();
  const calculateFn = useServerFn(calculatePayroll);
  const [month, setMonth] = useState(currentMonth());
  const [calculating, setCalculating] = useState(false);
  const entries = data.payroll.filter((entry) => entry.period === `${month}-01`);
  const nameFor = (userId: string) => data.staff.find((member) => member.user_id === userId)?.profile.full_name ?? "Former staff";
  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ["owner-data"] }); };
  async function calculate() { setCalculating(true); try { const result = await calculateFn({ data: { month } }); await refresh(); toast.success(`Calculated ${result.count} staff salaries from real attendance and paid leave`); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not calculate payroll"); } finally { setCalculating(false); } }
  return <div className="page-wrap page-stack animate-enter"><div className="grid min-w-0 gap-4 lg:flex lg:flex-wrap lg:items-end lg:justify-between"><div className="min-w-0 lg:flex-1"><PageHeader title="Staff Salaries" subtitle="Private Payroll • Attendance + paid leave + OT + bonus" /></div><div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 lg:w-[340px]"><Input className="min-w-0" aria-label="Payroll month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} /><Button className="shrink-0 px-3 sm:px-5" loading={calculating} icon={RefreshCw} onClick={calculate}>Calculate</Button></div></div>
    <div className="surface-row flex items-start gap-3 p-4"><EyeOff className="mt-0.5 size-5 shrink-0 text-primary" /><p className="text-sm text-muted-foreground"><strong className="text-foreground">Private by default.</strong> Staff see only their own salary, and only after you press Release.</p></div>
    {entries.length ? entries.map((entry) => <SalaryCard key={`${entry.id}-${entry.updated_at}`} entry={entry} name={nameFor(entry.user_id)} onSaved={refresh} />) : <Card><EmptyState icon={CircleDollarSign} title={`No payroll calculated for ${month}`} description="Calculate from approved staff attendance and paid leave. You can then add OT, bonus and advances before releasing each slip." action={<Button loading={calculating} icon={FileLock2} onClick={calculate}>Calculate {month} payroll</Button>} /></Card>}
  </div>;
}
