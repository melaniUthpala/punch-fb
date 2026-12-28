import { useRef, useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/serverFn";
import { QRCodeSVG } from "qrcode.react";
import { DatabaseBackup, Download, ImagePlus, LocateFixed, Save, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/integrations/firebase/client";
import { downloadBackup, markBackupDone, saveBusinessSettings, updateBusinessLogo } from "@/lib/punch.functions";
import { BUSINESS_TYPES, businessQrCode } from "@/lib/domain";
import { ownerDataQueryOptions } from "@/lib/queries";
import { Button, Card, Field, Input, PageHeader, Select, Toggle } from "@/components/ui";
import { BusinessLogo } from "@/components/BusinessLogo";
import { OwnerAccountCard } from "@/components/OwnerAccountCard";
import { OffDaysCard } from "@/components/OffDaysCard";
import { DangerZoneCard } from "@/components/DeleteFlows";

export function OwnerSettingsPage() {
  const { data } = useSuspenseQuery(ownerDataQueryOptions);
  const business = data.business;
  const queryClient = useQueryClient();
  const saveFn = useServerFn(saveBusinessSettings);
  const backupFn = useServerFn(downloadBackup);
  const logoFn = useServerFn(updateBusinessLogo);
  const qrRef = useRef<SVGSVGElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const [form, setForm] = useState({
    name: business.name, businessType: business.business_type, customBusinessType: business.custom_business_type ?? "",
    startTime: business.start_time.slice(0, 5), endTime: business.end_time.slice(0, 5), lateGraceMinutes: business.late_grace_minutes,
    gpsEnabled: business.gps_enabled, qrEnabled: business.qr_enabled, latitude: business.latitude ?? 0, longitude: business.longitude ?? 0,
    annualLeaveDays: business.annual_leave_days, casualLeaveDays: business.casual_leave_days, sickLeaveDays: business.sick_leave_days,
    locationRadiusM: business.location_radius_m,
  });
  const [saving, setSaving] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const qrValue = businessQrCode({ name: form.name, join_code: business.join_code });

  function useLocation() {
    if (!navigator.geolocation) { toast.error("GPS is not supported on this device"); return; }
    navigator.geolocation.getCurrentPosition((position) => { setForm((old) => ({ ...old, latitude: position.coords.latitude, longitude: position.coords.longitude, gpsEnabled: true })); toast.success("Current workplace GPS added"); }, () => toast.error("Allow location access to use current GPS"), { enableHighAccuracy: true, timeout: 10000 });
  }
  async function save(event: FormEvent) {
    event.preventDefault(); setSaving(true);
    try { await saveFn({ data: { ...form, businessType: form.businessType as "shop", businessId: business.id } }); await queryClient.invalidateQueries(); toast.success("Business settings saved — staff app branding updated"); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not save settings"); } finally { setSaving(false); }
  }
  function downloadQr() {
    if (!qrRef.current) return;
    const source = new XMLSerializer().serializeToString(qrRef.current);
    const blob = new Blob([source], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${form.name}-PUNCH-QR.svg`; anchor.click(); URL.revokeObjectURL(url);
    toast.success("Workplace QR downloaded");
  }
  async function backup() {
    setBackingUp(true);
    try {
      const backupData = await backupFn();
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `punch-backup-${business.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${new Date().toISOString().slice(0, 10)}.json`; anchor.click(); URL.revokeObjectURL(url);
      await markBackupDone().catch(() => undefined);
      await queryClient.invalidateQueries({ queryKey: ["owner-data"] });
      toast.success("Full business backup downloaded");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not download backup"); } finally { setBackingUp(false); }
  }
  async function refreshBranding() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["owner-data"] }),
      queryClient.invalidateQueries({ queryKey: ["workspace"] }),
    ]);
  }
  async function uploadLogo(file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { toast.error("Choose a JPG, PNG or WEBP logo"); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error("Business logo must be smaller than 2 MB"); return; }
    setLogoBusy(true);
    const previousPath = business.logo_url;
    const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
    const path = `${business.id}/${crypto.randomUUID()}.${extension}`;
    try {
      const { error } = await backend.storage.from("business-logos").upload(path, file, { contentType: file.type });
      if (error) throw error;
      await logoFn({ data: { businessId: business.id, logoUrl: path } });
      if (previousPath && previousPath !== path) await backend.storage.from("business-logos").remove([previousPath]);
      await refreshBranding();
      toast.success("Business logo updated — PUNCH logo replaced in your workspace");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not upload business logo"); }
    finally { setLogoBusy(false); }
  }
  async function removeLogo() {
    if (!business.logo_url) return;
    setLogoBusy(true);
    const previousPath = business.logo_url;
    try {
      await logoFn({ data: { businessId: business.id, logoUrl: null } });
      await backend.storage.from("business-logos").remove([previousPath]);
      await refreshBranding();
      toast.success("Business logo removed — default PUNCH logo restored");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not remove business logo"); }
    finally { setLogoBusy(false); }
  }

  return <div className="page-wrap page-stack animate-enter"><PageHeader title="Business Settings" subtitle="Owner Only • Branding, shift, leave & punch rules" />
    <OwnerAccountCard />
    <OffDaysCard />
    <form onSubmit={save} className="grid items-start gap-5 lg:grid-cols-[1.25fr_.75fr]">
      <div className="page-stack">
        <Card className="flex flex-col gap-5">
          <h2 className="headline text-xl">Business Identity</h2>
          <div className="flex flex-col items-center gap-4 rounded-lg border border-glass-border bg-background/40 p-4 text-center sm:flex-row sm:text-left">
            <BusinessLogo business={business} size="xl" />
            <div className="min-w-0 flex-1">
              <h3 className="font-extrabold">Business Logo</h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">Once uploaded, this logo replaces the PUNCH logo for you and your staff. It is never shown beside it.</p>
              <input ref={logoInput} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="Business logo file" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadLogo(file); event.target.value = ""; }} />
              <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                <Button type="button" size="sm" variant="secondary" icon={ImagePlus} loading={logoBusy} onClick={() => logoInput.current?.click()}>{business.logo_url ? "Change Logo" : "Upload Logo"}</Button>
                {business.logo_url ? <Button type="button" size="sm" variant="ghost" icon={Trash2} disabled={logoBusy} onClick={removeLogo}>Remove</Button> : null}
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">JPG, PNG or WEBP • up to 2 MB</p>
            </div>
          </div>
          <Field label="Business Name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Business Type" hint="This changes your app color, icon and staff wording."><Select value={form.businessType} onChange={(e) => setForm({ ...form, businessType: e.target.value })}>{BUSINESS_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</Select></Field>
          {form.businessType === "other" ? <Field label="Custom Business Type"><Input required value={form.customBusinessType} onChange={(e) => setForm({ ...form, customBusinessType: e.target.value })} placeholder="Any business that fits this process" /></Field> : null}
          <div className="grid grid-cols-2 gap-3"><Field label="Start Time"><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></Field><Field label="End Time"><Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></Field></div>
          <Field label="Late Grace Period"><Select value={form.lateGraceMinutes} onChange={(e) => setForm({ ...form, lateGraceMinutes: Number(e.target.value) })}><option value={0}>No grace</option><option value={10}>10 minutes</option><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={60}>60 minutes</option></Select></Field>
        </Card>
        <Card className="flex flex-col gap-4"><h2 className="headline text-xl">Punch Methods & Location</h2><Toggle checked={form.gpsEnabled} onChange={(checked) => setForm({ ...form, gpsEnabled: checked })} label="GPS Verification" description={`Staff must be within ${form.locationRadiusM}m`} /><Toggle checked={form.qrEnabled} onChange={(checked) => setForm({ ...form, qrEnabled: checked })} label="QR Punch" description="Validate this business’s unique QR" />{form.gpsEnabled ? <><div className="flex justify-end"><Button type="button" size="sm" variant="secondary" icon={LocateFixed} onClick={useLocation}>Use Current GPS</Button></div><div className="grid grid-cols-2 gap-3"><Field label="Latitude"><Input type="number" step="any" required value={form.latitude} onChange={(e) => setForm({ ...form, latitude: Number(e.target.value) })} /></Field><Field label="Longitude"><Input type="number" step="any" required value={form.longitude} onChange={(e) => setForm({ ...form, longitude: Number(e.target.value) })} /></Field></div><Field label="Allowed Radius (metres)"><Input type="number" min="20" max="5000" value={form.locationRadiusM} onChange={(e) => setForm({ ...form, locationRadiusM: Number(e.target.value) })} /></Field></> : null}</Card>
        <Card><h2 className="headline mb-4 text-xl">Leave Rules</h2><div className="grid grid-cols-3 gap-3"><Field label="Annual"><Input type="number" min="0" value={form.annualLeaveDays} onChange={(e) => setForm({ ...form, annualLeaveDays: Number(e.target.value) })} /></Field><Field label="Casual"><Input type="number" min="0" value={form.casualLeaveDays} onChange={(e) => setForm({ ...form, casualLeaveDays: Number(e.target.value) })} /></Field><Field label="Sick"><Input type="number" min="0" value={form.sickLeaveDays} onChange={(e) => setForm({ ...form, sickLeaveDays: Number(e.target.value) })} /></Field></div></Card>
        <Button type="submit" size="lg" loading={saving} icon={Save}>Save Settings</Button>
      </div>
      <div className="page-stack lg:sticky lg:top-6">
        <Card className="flex flex-col items-center text-center"><div className="rounded-md border border-glass-border bg-card p-4 shadow-sm"><QRCodeSVG ref={qrRef} value={qrValue} size={210} level="H" includeMargin /></div><h2 className="headline mt-4 break-all text-lg text-primary">{qrValue}</h2><p className="mt-1 body-copy text-muted-foreground">Print and stick this QR at your workplace.</p><Button type="button" variant="secondary" className="mt-4" icon={Download} onClick={downloadQr}>Download QR</Button></Card>
        <Card><div className="flex size-11 items-center justify-center rounded-lg bg-primary-container text-on-primary-container"><DatabaseBackup className="size-5" /></div><h2 className="headline mt-4 text-xl">Your Data Backup</h2><p className="mt-2 body-copy text-muted-foreground">Download business settings, staff, invites, attendance, leave and payroll in one JSON file. Keep a monthly copy safe.</p><Button type="button" full className="mt-5" loading={backingUp} icon={Download} onClick={backup}>Download Backup</Button><p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />Only the business Owner can download this file.</p></Card>
      </div>
    </form>
    <DangerZoneCard />
  </div>;
}
