import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/serverFn";
import { ArrowRight, BriefcaseBusiness, Check, LocateFixed, LogOut, MapPin, Store } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/integrations/firebase/client";
import { createBusiness, joinWorkplace } from "@/lib/punch.functions";
import { BUSINESS_TYPES } from "@/lib/domain";
import { BUSINESS_SELECTION_KEY, resolveBusinessType } from "@/lib/business-selection";
import type { BusinessType } from "@/lib/domain";
import { workspaceQueryOptions } from "@/lib/queries";
import { Brand } from "@/components/Brand";
import { BusinessLogo } from "@/components/BusinessLogo";
import { Button, Card, ErrorText, Field, Input, Select, Toggle } from "@/components/ui";

export function BusinessSetupPage({ initialBusinessType }: { initialBusinessType?: BusinessType }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const createBusinessFn = useServerFn(createBusiness);
  const [name, setName] = useState("");
  const [type, setType] = useState<BusinessType>(initialBusinessType ?? "shop");
  const [customType, setCustomType] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("17:00");
  const [grace, setGrace] = useState(30);
  const [gps, setGps] = useState(false);
  const [qr, setQr] = useState(true);
  const [coordinates, setCoordinates] = useState({ latitude: 0, longitude: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setType(resolveBusinessType(initialBusinessType, window.localStorage.getItem(BUSINESS_SELECTION_KEY)));
  }, [initialBusinessType]);

  function useLocation() {
    if (!navigator.geolocation) return setError("GPS is not supported on this device");
    navigator.geolocation.getCurrentPosition((position) => {
      setCoordinates({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      setGps(true); toast.success("Workplace location added");
    }, () => setError("Allow location access to set your workplace GPS"), { enableHighAccuracy: true, timeout: 10000 });
  }

  async function submit(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError("");
    try {
      await createBusinessFn({ data: { name, businessType: type, customBusinessType: customType, startTime, endTime, lateGraceMinutes: grace, gpsEnabled: gps, qrEnabled: qr, ...coordinates } });
      window.localStorage.removeItem(BUSINESS_SELECTION_KEY);
      await queryClient.invalidateQueries(); toast.success(`${name} is ready`);
      await navigate({ to: "/staff", replace: true });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create your business"); } finally { setLoading(false); }
  }

  return <main className="mx-auto max-w-3xl px-5 py-8">
    <div className="flex items-center justify-between"><Brand compact linked={false} /><Link to="/auth" className="text-xs font-bold text-muted-foreground">Sign in later</Link></div>
    <div className="mt-8 flex items-center gap-2">{["Owner account", "Business setup", "Invite staff"].map((label, index) => <div key={label} className="flex flex-1 items-center gap-2"><div className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${index < 2 ? "bg-primary text-primary-foreground" : "bg-primary-container text-on-primary-container"}`}>{index === 0 ? <Check className="size-4" /> : index + 1}</div><span className="hidden text-xs font-bold sm:block">{label}</span>{index < 2 ? <div className="h-px flex-1 bg-primary/25" /> : null}</div>)}</div>
    <div className="mt-8"><h1 className="headline text-3xl">Tell us about your business</h1><p className="mt-2 body-copy text-muted-foreground">PUNCH will adapt its colors, icons and staff wording to match.</p></div>
    <Card className="mt-6"><form onSubmit={submit} className="flex flex-col gap-5">
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Field label="Business Name"><Input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Perera Stores" /></Field>
      <Field label="Business Type"><Select value={type} onChange={(e) => { const selected = resolveBusinessType(e.target.value, null); setType(selected); window.localStorage.setItem(BUSINESS_SELECTION_KEY, selected); }}>{BUSINESS_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</Select></Field>
      {type === "other" ? <Field label="Your Business Type"><Input required value={customType} onChange={(e) => setCustomType(e.target.value)} placeholder="e.g. Printing Studio, Gym, tailoring" /></Field> : null}
      <div className="grid grid-cols-2 gap-3"><Field label="Work starts"><Input type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} /></Field><Field label="Work ends"><Input type="time" required value={endTime} onChange={(e) => setEndTime(e.target.value)} /></Field></div>
      <Field label="Late Grace"><Select value={grace} onChange={(e) => setGrace(Number(e.target.value))}><option value={0}>No grace</option><option value={10}>10 minutes</option><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={60}>60 minutes</option></Select></Field>
      <div className="grid gap-3 sm:grid-cols-2"><Toggle checked={gps} onChange={setGps} label="GPS Punch" description="Verify staff at your workplace" /><Toggle checked={qr} onChange={setQr} label="QR Punch" description="Use your business wall QR" /></div>
      {gps ? <div className="rounded-md bg-primary-container/60 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm font-bold"><MapPin className="size-4 text-primary" />Workplace GPS location</div><Button type="button" variant="secondary" size="sm" icon={LocateFixed} onClick={useLocation}>Use current GPS</Button></div><div className="mt-3 grid grid-cols-2 gap-3"><Field label="Latitude"><Input type="number" step="any" required value={coordinates.latitude} onChange={(e) => setCoordinates((old) => ({ ...old, latitude: Number(e.target.value) }))} /></Field><Field label="Longitude"><Input type="number" step="any" required value={coordinates.longitude} onChange={(e) => setCoordinates((old) => ({ ...old, longitude: Number(e.target.value) }))} /></Field></div></div> : null}
      <Button type="submit" size="lg" full loading={loading}>Create business & invite staff <ArrowRight className="size-4" /></Button>
    </form></Card>
  </main>;
}

export function JoinWorkplacePage({ initialCode = "" }: { initialCode?: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const joinWorkplaceFn = useServerFn(joinWorkplace);
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { const saved = window.localStorage.getItem("punch_join_code"); if (!initialCode && saved) setCode(saved); }, [initialCode]);
  async function submit(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError("");
    try {
      await joinWorkplaceFn({ data: { code: code.trim() } });
      window.localStorage.removeItem("punch_join_code"); await queryClient.invalidateQueries();
      await navigate({ to: "/pending", replace: true });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not join workplace"); } finally { setLoading(false); }
  }
  return <main className="flex min-h-screen items-center justify-center px-5 py-10"><Card className="w-full max-w-md">
    <div className="flex size-12 items-center justify-center rounded-lg bg-primary-container text-on-primary-container"><BriefcaseBusiness className="size-6" /></div><h1 className="headline mt-5 text-2xl">Join your workplace</h1><p className="mt-2 body-copy text-muted-foreground">Enter the business code or the invite token your Owner sent.</p>
    <form onSubmit={submit} className="mt-6 space-y-4">{error ? <ErrorText>{error}</ErrorText> : null}<Field label="Business Code or Invite Token"><Input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABC123" className="uppercase" /></Field><Button type="submit" full loading={loading}>Request to join <ArrowRight className="size-4" /></Button></form>
  </Card></main>;
}

export function WorkspaceDecision() {
  const { data: workspace } = useSuspenseQuery(workspaceQueryOptions);
  const navigate = useNavigate();
  useEffect(() => {
    const hasSavedInvite = Boolean(window.localStorage.getItem("punch_join_code"));
    const destination = workspace.role === "owner" && workspace.business ? "/dashboard" : workspace.membership?.status === "approved" ? "/punch" : workspace.membership ? "/pending" : hasSavedInvite ? "/join" : "/setup";
    void navigate({ to: destination, replace: true });
  }, [navigate, workspace]);
  return <main className="flex min-h-screen items-center justify-center"><div className="glass-card flex items-center gap-3 p-5"><Store className="size-5 text-primary" /><span className="text-sm font-bold">Opening your workplace…</span></div></main>;
}

export function PendingApprovalPage() {
  const { data: workspace, refetch } = useSuspenseQuery(workspaceQueryOptions);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  async function check() { const result = await refetch(); if (result.data?.membership?.status === "approved") await navigate({ to: "/punch" }); else toast.info("Still waiting for Owner approval"); }
  async function signOut() { await queryClient.cancelQueries(); queryClient.clear(); await backend.auth.signOut(); await navigate({ to: "/auth", replace: true }); }
  return <main className="flex min-h-screen items-center justify-center px-5 py-10"><Card className="w-full max-w-md text-center">
    <div className="mx-auto flex justify-center">{workspace.business ? <BusinessLogo business={workspace.business} size="lg" /> : <div className="flex size-14 items-center justify-center rounded-full bg-primary-container text-on-primary-container"><BriefcaseBusiness className="size-7" /></div>}</div>
    <h1 className="headline mt-5 text-2xl">{workspace.membership?.status === "rejected" ? "Request not approved" : workspace.membership?.status === "inactive" ? "Account deactivated" : "Waiting for approval"}</h1>
    <p className="mt-3 body-copy text-muted-foreground">Hi {workspace.profile.full_name}, {workspace.membership?.status === "rejected" ? "please contact your Owner for another invitation." : workspace.membership?.status === "inactive" ? "your access has been turned off. Please contact your Owner if this is a mistake." : `your Owner at ${workspace.business?.name ?? "your workplace"} needs to approve your account first.`}</p>
    <div className="mt-6 space-y-3">{workspace.membership?.status !== "rejected" ? <Button full onClick={check}>Check again</Button> : null}<Button full variant="ghost" icon={LogOut} onClick={signOut}>Sign out</Button></div>
  </Card></main>;
}
