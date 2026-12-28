import { useEffect, useRef, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/serverFn";
import { CalendarDays, Camera, CheckCircle2, Clock3, Fingerprint, History, LockKeyhole, LogIn, LogOut, MapPin, QrCode, ShieldCheck, TimerReset } from "lucide-react";
import { toast } from "sonner";
import { punchAttendance } from "@/lib/punch.functions";
import { businessTypeConfig, currentMonth, formatShiftTime, formatTime, dayStatus } from "@/lib/domain";
import { staffDataQueryOptions } from "@/lib/queries";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader } from "@/components/ui";

type Coordinates = { latitude: number; longitude: number };
type Detector = { detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> };

function QrCapture({ onCode }: { onCode: (code: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onCodeRef = useRef(onCode);
  onCodeRef.current = onCode;
  const [cameraError, setCameraError] = useState("");
  useEffect(() => {
    let stream: MediaStream | null = null; let active = true; let frame = 0;
    async function start() {
      try {
        const DetectorClass = (window as unknown as { BarcodeDetector?: new (options: { formats: string[] }) => Detector }).BarcodeDetector;
        if (!DetectorClass) { setCameraError("Live camera scanning is not supported here. Type the QR code below."); return; }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (!active || !videoRef.current) return;
        videoRef.current.srcObject = stream; await videoRef.current.play();
        const detector = new DetectorClass({ formats: ["qr_code"] });
        const scan = async () => {
          if (!active || !videoRef.current) return;
          try { const codes = await detector.detect(videoRef.current); if (codes[0]?.rawValue) { onCodeRef.current(codes[0].rawValue); active = false; return; } } catch { /* keep scanning */ }
          frame = window.requestAnimationFrame(() => { void scan(); });
        };
        await scan();
      } catch { setCameraError("Camera permission is needed, or you can type the QR code below."); }
    }
    void start();
    return () => { active = false; window.cancelAnimationFrame(frame); stream?.getTracks().forEach((track) => track.stop()); };
  }, []);
  return <div><div className="relative mx-auto aspect-square max-w-[280px] overflow-hidden rounded-xl bg-foreground"><video ref={videoRef} muted playsInline className="size-full object-cover" /><div className="scan-line pointer-events-none absolute left-5 right-5 top-1/2 h-0.5 bg-primary-light shadow-button" /><div className="pointer-events-none absolute inset-5 border-2 border-primary-light/70 rounded-lg" /></div>{cameraError ? <p className="mt-3 text-center text-xs text-muted-foreground">{cameraError}</p> : <p className="mt-3 flex items-center justify-center gap-2 text-xs text-muted-foreground"><Camera className="size-4" />Point at your workplace wall QR</p>}</div>;
}

export function StaffPunchPage() {
  const { data } = useSuspenseQuery(staffDataQueryOptions);
  const queryClient = useQueryClient();
  const punchFn = useServerFn(punchAttendance);
  const [now, setNow] = useState(new Date());
  const [method, setMethod] = useState<"GPS" | "QR" | "MANUAL">(data.business.gps_enabled ? "GPS" : data.business.qr_enabled ? "QR" : "MANUAL");
  const [busy, setBusy] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [pendingAction, setPendingAction] = useState<"in" | "out">("in");
  const [qrCode, setQrCode] = useState("");
  const [message, setMessage] = useState(dayStatus(data.business, data.today).off ? `Today is a day off (${dayStatus(data.business, data.today).label}). You can still punch if you work.` : "Ready to punch");
  const [location, setLocation] = useState<Coordinates>({ latitude: 0, longitude: 0 });
  const today = data.attendance.find((row) => row.work_date === data.today);
  const monthRows = data.attendance.filter((row) => row.work_date.startsWith(currentMonth()));
  const type = businessTypeConfig(data.business);

  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(timer); }, []);
  useEffect(() => {
    if (!data.business.gps_enabled || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((position) => setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude }), () => setMessage("Allow GPS access to punch from your workplace"), { enableHighAccuracy: true, timeout: 10000 });
  }, [data.business.gps_enabled]);

  async function currentCoordinates(): Promise<Coordinates> {
    if (!data.business.gps_enabled) return { latitude: 0, longitude: 0 };
    if (location.latitude || location.longitude) return location;
    return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition((position) => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }), () => reject(new Error("GPS permission is required to punch")), { enableHighAccuracy: true, timeout: 10000 }));
  }
  async function performPunch(action: "in" | "out", scannedCode = "") {
    setBusy(true);
    try {
      const coordinates = await currentCoordinates();
      const result = await punchFn({ data: { action, ...coordinates, method, qrCode: scannedCode } }) as { is_late: boolean; late_minutes: number; queued?: boolean };
      const base = action === "in" ? result.is_late ? `Punched in — ${result.late_minutes} min late.` : "Punched in on time ✓" : "Punched out. See you tomorrow!";
      const text = result.queued ? `${base} Saved on this phone, it syncs when you are online.` : base;
      setMessage(text); toast.success(text); setShowQr(false); setQrCode(""); await queryClient.invalidateQueries({ queryKey: ["staff-data"] });
    } catch (cause) { const text = cause instanceof Error ? cause.message : "Could not save your punch"; setMessage(text); toast.error(text); } finally { setBusy(false); }
  }
  function startPunch(action: "in" | "out") {
    setPendingAction(action);
    if (method === "QR" && action === "in") setShowQr(true); else void performPunch(action);
  }

  return <div className="page-wrap page-stack animate-enter"><PageHeader title={`Hi ${data.membership.job_title}`} subtitle={`Welcome to ${data.business.name} • ${formatShiftTime(data.business.start_time)} – ${formatShiftTime(data.business.end_time)}`} action={<Badge><type.icon className="size-3.5" />{type.label}</Badge>} />
    <Card className="flex flex-col items-center gap-6 text-center">
      <div className="inline-flex rounded-full border border-glass-border bg-card/70 p-1">{([...(data.business.gps_enabled ? ["GPS"] : []), ...(data.business.qr_enabled ? ["QR"] : []), ...(!data.business.gps_enabled && !data.business.qr_enabled ? ["MANUAL"] : [])] as Array<"GPS" | "QR" | "MANUAL">).map((item) => <button key={item} type="button" onClick={() => setMethod(item)} className={`rounded-full px-6 py-2 text-xs font-bold ${method === item ? "brand-gradient" : "text-muted-foreground"}`}>{item}</button>)}</div>
      <div><div className="number headline text-5xl tracking-tight sm:text-6xl">{now.toLocaleTimeString("en-GB", { timeZone: "Asia/Colombo", hour12: false })}</div><p className="mt-2 text-sm font-bold text-primary">{now.toLocaleDateString("en-GB", { timeZone: "Asia/Colombo", weekday: "long", day: "2-digit", month: "short" })} • Asia/Colombo</p></div>
      <div className="flex flex-wrap justify-center gap-2">{data.business.gps_enabled ? <Badge tone={location.latitude ? "success" : "neutral"}><MapPin className="size-3.5" />{location.latitude ? "GPS Ready" : "GPS Waiting"}</Badge> : null}{data.business.qr_enabled ? <Badge><QrCode className="size-3.5" />QR Enabled</Badge> : null}<Badge tone="neutral"><ShieldCheck className="size-3.5" />{method} Verification</Badge></div>
      <div className="grid w-full gap-3 sm:grid-cols-2"><Button size="lg" loading={busy} disabled={Boolean(today?.punch_in)} icon={LogIn} onClick={() => startPunch("in")}>{today?.punch_in ? "PUNCHED IN" : "PUNCH IN"}</Button><Button size="lg" variant="danger" loading={busy} disabled={!today?.punch_in || Boolean(today.punch_out)} icon={LogOut} onClick={() => startPunch("out")}>{today?.punch_out ? "PUNCHED OUT" : "PUNCH OUT"}</Button></div>
      <div className="w-full rounded-md border border-glass-border bg-success-bg/60 px-4 py-3 text-sm font-semibold text-success-text">{message}</div>
      {today ? <p className="text-xs text-muted-foreground">Today: {formatTime(today.punch_in)} – {formatTime(today.punch_out)} • {today.method}{today.is_late ? ` • Late ${today.late_minutes}m` : " • On time"}</p> : null}
    </Card>
    <div className="grid gap-4 md:grid-cols-2"><Card className="flex items-center justify-between"><div><p className="label text-muted-foreground">This Month Days</p><p className="number headline mt-1 text-2xl">{monthRows.length} Days</p><p className="mt-1 text-xs text-success-text">{monthRows.filter((row) => !row.is_late).length} on-time punches</p></div><CalendarDays className="size-9 text-primary" /></Card><Card className="flex items-center justify-between"><div><p className="label text-muted-foreground">Monthly Salary</p><p className="headline mt-1 text-xl">Salary Locked</p><p className="mt-1 text-xs text-muted-foreground">Unlocks when Owner releases</p></div><LockKeyhole className="size-9 text-primary" /></Card></div>
    {showQr ? <Modal title="Scan Workplace QR" onClose={() => setShowQr(false)}><QrCapture onCode={(code) => { setQrCode(code); void performPunch(pendingAction, code); }} /><Field label="Or type the QR code" className="mt-5"><Input value={qrCode} onChange={(e) => setQrCode(e.target.value)} placeholder="PUNCH-YOUR-BUSINESS-CODE" className="uppercase" /></Field><Button full className="mt-4" loading={busy} icon={QrCode} disabled={!qrCode} onClick={() => performPunch(pendingAction, qrCode)}>Verify QR & Punch In</Button></Modal> : null}
  </div>;
}

export function StaffHistoryPage() {
  const { data } = useSuspenseQuery(staffDataQueryOptions);
  const [month, setMonth] = useState(currentMonth());
  const rows = data.attendance.filter((row) => row.work_date.startsWith(month));
  const late = rows.filter((row) => row.is_late).length;
  return <div className="page-wrap page-stack animate-enter"><PageHeader title="Attendance History" subtitle="Your own punch records • Asia/Colombo" action={<Input aria-label="History month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />} />
    <div className="grid grid-cols-3 gap-3">{[[rows.length, "Present", "text-success-text"], [late, "Late", "text-warning-text"], [rows.filter((row) => row.punch_out).length, "Completed", "text-primary"]].map(([value, label, color]) => <Card key={String(label)} className="p-4 text-center"><p className={`number headline text-2xl ${color}`}>{value}</p><p className="mt-1 label text-muted-foreground">{label}</p></Card>)}</div>
    <Card><h2 className="headline mb-4 text-xl">Daily Records</h2>{rows.length ? <div className="space-y-3">{rows.map((row) => <div key={row.id} className="surface-row flex flex-wrap items-center justify-between gap-3 p-4"><div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-full bg-primary-container text-on-primary-container"><Fingerprint className="size-5" /></div><div><p className="font-bold">{new Date(`${row.work_date}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" })}</p><p className="number text-xs text-muted-foreground">{formatTime(row.punch_in)} – {formatTime(row.punch_out)} • {row.method}</p></div></div><Badge tone={row.is_late ? "warning" : "success"}>{row.is_late ? `Late ${row.late_minutes}m` : "On Time"}</Badge></div>)}</div> : <EmptyState icon={History} title="No punches this month" description="Your real punch history will appear here after your first workday." />}</Card>
  </div>;
}
