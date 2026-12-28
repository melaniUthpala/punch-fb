import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/serverFn";
import { Pencil, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { correctAttendance } from "@/lib/punch.functions";
import { formatTime, type AttendanceRecord, type StaffWithProfile } from "@/lib/domain";
import { auditLogsQueryOptions, ownerDataQueryOptions } from "@/lib/queries";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader } from "@/components/ui";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { MonthlyReports } from "@/components/MonthlyReports";

const hhmm = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit", hour12: false }) : "");

// A punch made offline reaches the server later. If the server time is far from the phone time, flag it for review.
function syncedLate(rec?: AttendanceRecord) {
  if (!rec || (rec as { edited?: boolean }).edited) return false;
  const ms = (rec as { server_ts?: { toMillis?: () => number } }).server_ts?.toMillis?.();
  return !!ms && Math.abs(ms - new Date(rec.punch_in).getTime()) > 10 * 60000;
}

export function OwnerAttendancePage() {
  const { data } = useSuspenseQuery(ownerDataQueryOptions);
  const { data: logs } = useSuspenseQuery(auditLogsQueryOptions);
  const queryClient = useQueryClient();
  const correctFn = useServerFn(correctAttendance);
  const [date, setDate] = useState(data.today);
  const [editing, setEditing] = useState<string | null>(null);
  const [inTime, setInTime] = useState("");
  const [outTime, setOutTime] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const earliest = new Date(Date.now() - 119 * 86400000).toISOString().slice(0, 10);
  const rows = data.staff.filter((m) => m.status === "approved").map((m) => ({ m, rec: data.attendance.find((r) => r.user_id === m.user_id && r.work_date === date) }));

  function openEditor(m: StaffWithProfile, rec?: AttendanceRecord) { setEditing(m.user_id); setInTime(hhmm(rec?.punch_in ?? null)); setOutTime(hhmm(rec?.punch_out ?? null)); setReason(""); }
  async function save(userId: string) {
    setSaving(true);
    try {
      await correctFn({ data: { userId, workDate: date, punchIn: inTime, punchOut: outTime, reason } });
      await queryClient.invalidateQueries({ queryKey: ["owner-data"] });
      await queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
      toast.success("Attendance corrected and logged"); setEditing(null);
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not save the correction"); } finally { setSaving(false); }
  }

  return <div className="page-wrap page-stack animate-enter">
    <PageHeader title="Attendance" subtitle="Correct a missed or wrong punch • every change is logged forever" action={<Input type="date" min={earliest} max={data.today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Attendance date" />} />
    <MonthlyReports />
    <Card className="flex flex-col gap-3">
      <h2 className="headline text-xl">Staff on {date}</h2>
      {rows.length ? rows.map(({ m, rec }) => <div key={m.id} className="surface-row flex min-w-0 flex-col gap-3 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <ProfileAvatar name={m.profile.full_name} path={m.profile.avatar_url} />
          <div className="min-w-0 flex-1"><p className="truncate font-bold">{m.profile.full_name}</p><p className="text-sm text-muted-foreground">{rec ? `${formatTime(rec.punch_in)} → ${formatTime(rec.punch_out)}` : "No punch recorded"}</p></div>
          {rec?.is_late ? <Badge tone="warning" className="shrink-0">Late</Badge> : null}
          {syncedLate(rec) ? <Badge tone="warning" className="shrink-0">Synced late</Badge> : null}
          {(rec as (AttendanceRecord & { edited?: boolean }) | undefined)?.edited ? <Badge tone="neutral" className="shrink-0">Edited</Badge> : null}
          <Button type="button" size="sm" variant="secondary" icon={Pencil} onClick={() => openEditor(m, rec)}>{rec ? "Edit" : "Add"}</Button>
        </div>
        {editing === m.user_id ? <div className="grid gap-3 border-t border-glass-border pt-3 sm:grid-cols-2">
          <Field label="Punch in"><Input type="time" value={inTime} onChange={(e) => setInTime(e.target.value)} /></Field>
          <Field label="Punch out (optional)"><Input type="time" value={outTime} onChange={(e) => setOutTime(e.target.value)} /></Field>
          <div className="sm:col-span-2"><Field label="Reason (required)"><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Forgot to punch out, phone battery died" /></Field></div>
          <div className="flex gap-2 sm:col-span-2"><Button type="button" loading={saving} onClick={() => void save(m.user_id)}>Save correction</Button><Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button></div>
        </div> : null}
      </div>) : <EmptyState icon={ScrollText} title="No approved staff yet" description="Approve staff first, then you can review their attendance here." />}
    </Card>
    <Card className="flex flex-col gap-3">
      <h2 className="headline text-xl">Change history</h2>
      {logs.length ? logs.map((log) => <div key={log.id} className="surface-row min-w-0 p-4 text-sm">
        <p className="flex flex-wrap items-center gap-2 font-bold">{log.staff_name} • {log.work_date}<Badge tone={log.action === "add" ? "success" : "warning"}>{log.action === "add" ? "Added" : "Edited"}</Badge></p>
        <p className="mt-1 text-muted-foreground">{formatTime(log.old_punch_in)} → {formatTime(log.old_punch_out)} became <strong className="text-foreground">{formatTime(log.new_punch_in)} → {formatTime(log.new_punch_out)}</strong></p>
        <p className="mt-1">Reason: {log.reason}</p>
        <p className="mt-1 text-xs text-muted-foreground">By {log.changed_by_name} • {new Date(log.created_at).toLocaleString("en-LK", { timeZone: "Asia/Colombo" })}</p>
      </div>) : <p className="text-sm text-muted-foreground">No corrections yet. Any change you make to a punch will appear here and cannot be deleted.</p>}
    </Card>
  </div>;
}
