import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/serverFn";
import { CalendarClock, Check, CheckCircle2, Clipboard, Clock3, MessageCircle, Plus, Send, UserCheck, UserRound, UsersRound, X } from "lucide-react";
import { toast } from "sonner";
import { createStaffInvite, reviewStaff, setStaffActive } from "@/lib/punch.functions";
import { BackupReminder } from "@/components/BackupReminder";
import { formatTime, type StaffInvite, type StaffWithProfile, dayStatus } from "@/lib/domain";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { ownerDataQueryOptions } from "@/lib/queries";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader } from "@/components/ui";

export function OwnerDashboardPage() {
  const { data } = useSuspenseQuery(ownerDataQueryOptions);
  const approved = data.staff.filter((member) => member.status === "approved");
  const pending = data.staff.filter((member) => member.status === "pending");
  const todayRows = data.attendance.filter((row) => row.work_date === data.today);
  const present = todayRows.length;
  const late = todayRows.filter((row) => row.is_late).length;
  const off = dayStatus(data.business, data.today);
  const pendingLeaves = data.leaves.filter((leave) => leave.status === "pending");
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${data.today}T00:00:00Z`); date.setUTCDate(date.getUTCDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    return { key, label: date.toLocaleDateString("en", { weekday: "short", timeZone: "UTC" }), count: data.attendance.filter((row) => row.work_date === key).length };
  });
  const max = Math.max(1, ...week.map((day) => day.count));
  return <div className="page-wrap page-stack animate-enter">
    <PageHeader title="Dashboard" subtitle={`${data.business.name} • Today${off.off ? ` • ${off.label}` : ""}`} action={<Link to="/staff" className="brand-gradient inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-bold"><Plus className="size-4" />Add Staff</Link>} />
    <BackupReminder business={data.business} />
    <div className="grid gap-5 lg:grid-cols-[1.35fr_.65fr]">
      <Card>
        <div className="flex items-center justify-between gap-3"><div><p className="label text-muted-foreground">Total Present</p><p className="number headline mt-1 text-3xl">{present} / {approved.length} Staff</p></div><Badge tone="success">{approved.length ? Math.round(present * 100 / approved.length) : 0}% Today</Badge></div>
        <div className="mt-7 grid h-36 grid-cols-7 items-end gap-2">{week.map((day, index) => <div key={day.key} className="flex h-full flex-col items-center justify-end gap-2"><div className={`w-full rounded-t-md ${index === 6 ? "brand-gradient" : "bg-primary/30"}`} style={{ height: `${Math.max(5, day.count / max * 100)}%` }} /><span className={`text-[10px] font-bold ${index === 6 ? "text-primary" : "text-muted-foreground"}`}>{day.label}</span></div>)}</div>
      </Card>
      <div className="grid grid-cols-3 gap-3 lg:grid-cols-1">
        {[{ label: "Late", value: late, color: "text-warning" }, { label: "Absent", value: off.off ? 0 : Math.max(0, approved.length - present), color: "text-danger" }, { label: "Pending", value: pending.length, color: "text-primary" }].map(({ label, value, color }) => <Card key={label} className="flex flex-col items-center justify-center p-3 text-center lg:flex-row lg:justify-between lg:p-4 lg:text-left"><span className="order-2 label text-muted-foreground">{label}</span><span className={`number headline text-2xl ${color}`}>{value}</span></Card>)}
      </div>
    </div>
    {pending.length ? <Card className="border-primary/30"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-full bg-primary-container text-on-primary-container"><UserCheck className="size-5" /></div><div><h2 className="headline text-lg">{pending.length} staff approval{pending.length > 1 ? "s" : ""} waiting</h2><p className="text-xs text-muted-foreground">Review before they can punch.</p></div></div><Link to="/staff" className="text-sm font-bold text-primary">Review now →</Link></div></Card> : null}
    {pendingLeaves.length ? <Link to="/leave-inbox" className="surface-row flex items-center gap-3 border border-primary/30 p-4 text-sm"><UserCheck className="size-5 shrink-0 text-primary" /><span className="min-w-0 flex-1"><strong>{pendingLeaves.length} leave request{pendingLeaves.length > 1 ? "s" : ""} waiting.</strong> Tap to approve or reject.</span></Link> : null}
    <Card>
      <div className="mb-4 flex items-center justify-between"><h2 className="headline text-xl">Today's Staff</h2><Badge>{approved.length} Shown</Badge></div>
      {approved.length ? <div className="space-y-3">{approved.map((member) => {
        const row = todayRows.find((item) => item.user_id === member.user_id);
        const status = !row ? (off.off ? { text: "Day off", tone: "neutral" as const } : { text: "Absent", tone: "danger" as const }) : row.punch_out ? { text: "Done", tone: "success" as const } : row.is_late ? { text: `Late ${row.late_minutes}m`, tone: "warning" as const } : { text: "On Time", tone: "success" as const };
        return <div key={member.id} className="surface-row flex items-center justify-between gap-3 p-3"><div className="flex min-w-0 items-center gap-3"><ProfileAvatar name={member.profile.full_name} path={member.profile.avatar_url} size="sm" /><div className="min-w-0"><p className="truncate text-sm font-bold">{member.profile.full_name}</p><p className="text-xs text-muted-foreground">{row ? `${formatTime(row.punch_in)}${row.punch_out ? ` – ${formatTime(row.punch_out)}` : ""}` : "No punch yet"}</p></div></div><Badge tone={status.tone}>{status.text}</Badge></div>;
      })}</div> : <EmptyState icon={UsersRound} title="No approved staff yet" description="Create an invite, share it on WhatsApp, then approve the staff account." action={<Link to="/staff" className="text-sm font-bold text-primary">Invite your first staff member →</Link>} />}
    </Card>
  </div>;
}

export function StaffManagementPage() {
  const { data } = useSuspenseQuery(ownerDataQueryOptions);
  const queryClient = useQueryClient();
  const inviteFn = useServerFn(createStaffInvite);
  const reviewFn = useServerFn(reviewStaff);
  const [showInvite, setShowInvite] = useState(false);
  const [selected, setSelected] = useState<StaffWithProfile | null>(null);
  const [form, setForm] = useState({ fullName: "", phone: "", jobTitle: "Staff Member", dailyWage: 1500 });
  const [review, setReview] = useState({ dailyWage: 0, jobTitle: "Staff Member" });
  const [saving, setSaving] = useState(false);
  const activeFn = useServerFn(setStaffActive);
  const [toggling, setToggling] = useState<StaffWithProfile | null>(null);
  const inactive = data.staff.filter((member) => member.status === "inactive");
  const pending = data.staff.filter((member) => member.status === "pending");
  const approved = data.staff.filter((member) => member.status === "approved");

  async function submitInvite(event: FormEvent) {
    event.preventDefault(); setSaving(true);
    try {
      await inviteFn({ data: { businessId: data.business.id, ...form } });
      setShowInvite(false); setForm({ fullName: "", phone: "", jobTitle: "Staff Member", dailyWage: 1500 });
      await queryClient.invalidateQueries({ queryKey: ["owner-data"] });
      toast.success("Staff invite created — copy or send it below");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not create invite"); } finally { setSaving(false); }
  }
  function openReview(member: StaffWithProfile) { setSelected(member); setReview({ dailyWage: Number(member.daily_wage), jobTitle: member.job_title }); }
  async function approve(status: "approved" | "rejected") {
    if (!selected) return; setSaving(true);
    try { await reviewFn({ data: { memberId: selected.id, status, ...review } }); await queryClient.invalidateQueries({ queryKey: ["owner-data"] }); toast.success(status === "approved" ? "Staff approved — they can now punch" : "Request rejected"); setSelected(null); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not update staff"); } finally { setSaving(false); }
  }
  function inviteLink(token: string) { return `${window.location.origin}/register?code=${token}`; }
  async function copyLink(token: string) { await navigator.clipboard.writeText(inviteLink(token)); toast.success("Invite link copied"); }
  function whatsapp(invite: StaffInvite) {
    const text = `Hi ${invite.full_name}, join ${data.business.name} on PUNCH. Open this link, create your account, and wait for my approval: ${inviteLink(invite.invite_token)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  async function toggleActive() {
    if (!toggling) return;
    setSaving(true);
    try {
      await activeFn({ data: { memberId: toggling.id, active: toggling.status === "inactive" } });
      await queryClient.invalidateQueries({ queryKey: ["owner-data"] });
      toast.success(toggling.status === "inactive" ? "Staff reactivated" : "Staff deactivated. They can no longer punch."); setToggling(null);
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not update staff"); } finally { setSaving(false); }
  }

  return <div className="page-wrap page-stack animate-enter">
    <PageHeader title="Staff & Approvals" subtitle={`${approved.length} active • ${pending.length} waiting`} action={<Button icon={Plus} onClick={() => setShowInvite(true)}>Add Staff</Button>} />
    <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="label text-muted-foreground">General Business Code</p><p className="number headline mt-1 text-2xl tracking-[0.15em]">{data.business.join_code}</p><p className="mt-1 text-xs text-muted-foreground">Staff can also register with this reusable code.</p></div><Button variant="secondary" icon={Clipboard} onClick={() => { void navigator.clipboard.writeText(`${window.location.origin}/register?code=${data.business.join_code}`); toast.success("Business join link copied"); }}>Copy Join Link</Button></Card>
    <Card><div className="mb-4 flex items-center gap-2"><UserCheck className="size-5 text-primary" /><h2 className="headline text-xl">Owner Approval</h2></div>
      {pending.length ? <div className="space-y-3">{pending.map((member) => <div key={member.id} className="surface-row grid min-w-0 gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div className="min-w-0"><p className="break-words font-bold">{member.profile.full_name}</p><p className="break-words text-xs text-muted-foreground">{member.profile.email} • {member.job_title}</p></div><Button size="sm" onClick={() => openReview(member)}>Review request</Button></div>)}</div> : <EmptyState icon={CheckCircle2} title="All caught up" description="New staff registration requests will appear here for approval." />}
    </Card>
    <Card><h2 className="headline mb-4 text-xl">Your Team</h2>{approved.length ? <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{approved.map((member) => <div key={member.id} className="surface-row flex min-w-0 items-center gap-3 p-4"><ProfileAvatar name={member.profile.full_name} path={member.profile.avatar_url} /><div className="min-w-0 flex-1"><p className="truncate font-bold">{member.profile.full_name}</p><p className="truncate text-xs text-muted-foreground">{member.job_title} • Rs. {member.daily_wage}/day</p></div><Button type="button" size="sm" variant="secondary" className="shrink-0" onClick={() => setToggling(member)}>Deactivate</Button></div>)}</div> : <EmptyState icon={UserRound} title="No active staff" description="Approved staff will appear here." />}</Card>
    {inactive.length ? <Card><h2 className="headline mb-1 text-xl">Inactive staff</h2><p className="mb-4 text-sm text-muted-foreground">Resigned or paused. Their history is kept, but they cannot punch.</p><div className="grid grid-cols-1 gap-3 md:grid-cols-2">{inactive.map((member) => <div key={member.id} className="surface-row flex min-w-0 items-center gap-3 p-4"><ProfileAvatar name={member.profile.full_name} path={member.profile.avatar_url} /><div className="min-w-0 flex-1"><p className="truncate font-bold">{member.profile.full_name}</p><p className="truncate text-xs text-muted-foreground">{member.job_title}</p></div><Button type="button" size="sm" variant="secondary" className="shrink-0" onClick={() => setToggling(member)}>Reactivate</Button></div>)}</div></Card> : null}
    {toggling ? <Modal title={toggling.status === "inactive" ? "Reactivate staff?" : "Deactivate staff?"} onClose={() => setToggling(null)}><div className="space-y-4"><p className="text-sm">{toggling.status === "inactive" ? `${toggling.profile.full_name} will be able to punch again.` : `${toggling.profile.full_name} will not be able to punch or sign in to the app. Past attendance and salary history are kept, and you can reactivate them any time.`}</p><div className="flex gap-2"><Button type="button" loading={saving} onClick={() => void toggleActive()}>Confirm</Button><Button type="button" variant="secondary" onClick={() => setToggling(null)}>Cancel</Button></div></div></Modal> : null}
    <Card><h2 className="headline mb-4 text-xl">Sent Invites</h2>{data.invites.filter((invite) => invite.status === "open").length ? <div className="space-y-3">{data.invites.filter((invite) => invite.status === "open").map((invite) => <div key={invite.id} className="surface-row grid min-w-0 gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div className="min-w-0"><p className="break-words font-bold">{invite.full_name}</p><p className="mt-1 text-xs text-muted-foreground">{invite.job_title} • Waiting to register</p><p className="mt-2 truncate text-xs text-primary" title={inviteLink(invite.invite_token)}>{inviteLink(invite.invite_token)}</p></div><div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0"><Button size="sm" variant="secondary" icon={Clipboard} onClick={() => copyLink(invite.invite_token)}>Copy</Button><Button size="sm" variant="success" icon={MessageCircle} onClick={() => whatsapp(invite)}>WhatsApp</Button></div></div>)}</div> : <EmptyState icon={Send} title="No open invites" description="Use Add Staff to create a personal registration link." />}</Card>

    {showInvite ? <Modal title="Add Staff Member" onClose={() => setShowInvite(false)}><form onSubmit={submitInvite} className="space-y-4"><Field label="Full Name"><Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Staff member’s full name" /></Field><Field label="Phone Number"><Input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="077 123 4567" /></Field><Field label="Job Role"><Input required value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} /></Field><Field label="Daily Wage (Rs.)"><Input type="number" min="0" required value={form.dailyWage} onChange={(e) => setForm({ ...form, dailyWage: Number(e.target.value) })} /></Field><Button type="submit" full loading={saving} icon={Send}>Create Invite</Button><p className="text-center text-xs text-muted-foreground">Next, send the personal link through WhatsApp.</p></form></Modal> : null}
    {selected ? <Modal title={`Review ${selected.profile.full_name}`} onClose={() => setSelected(null)}><div className="space-y-4"><div className="surface-row p-4 text-sm"><p>{selected.profile.email}</p><p className="mt-1 text-muted-foreground">{selected.profile.phone || "No phone supplied"}</p></div><Field label="Job Role"><Input value={review.jobTitle} onChange={(e) => setReview({ ...review, jobTitle: e.target.value })} /></Field><Field label="Daily Wage (Rs.)"><Input type="number" min="0" value={review.dailyWage} onChange={(e) => setReview({ ...review, dailyWage: Number(e.target.value) })} /></Field><Button full loading={saving} icon={Check} onClick={() => approve("approved")}>Approve Staff Member</Button><Button full variant="danger" icon={X} onClick={() => approve("rejected")}>Reject Request</Button></div></Modal> : null}
  </div>;
}
