import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BriefcaseBusiness, CheckCircle2, KeyRound, Link2, LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/integrations/firebase/client";
import { Brand, BusinessPills } from "@/components/Brand";
import { Button, Card, ErrorText, Field, Input } from "@/components/ui";
import { BUSINESS_SELECTION_KEY, parseBusinessType } from "@/lib/business-selection";
import type { BusinessType } from "@/lib/domain";

function AuthFrame({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-screen items-center justify-center px-5 py-10">
    <div className="flex w-full max-w-[440px] flex-col gap-7"><div className="flex justify-center"><Brand linked={false} /></div>{children}<BusinessPills /></div>
  </main>;
}

function safeNext(next: string | undefined) {
  return next?.startsWith("/") && !next.startsWith("//") ? next : "/workspace";
}

export function AuthPage({ next }: { next?: string }) {
  const navigate = useNavigate();
  const destination = safeNext(next);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    void backend.auth.getUser().then(({ data }) => { if (data.user) void navigate({ to: destination, replace: true }); });
  }, [destination, navigate]);

  async function signIn(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError("");
    const { error: signInError } = await backend.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (signInError) return setError(signInError.message);
    await navigate({ to: destination, replace: true });
  }

  async function forgotPassword() {
    if (!email.trim()) return setError("Type your email first");
    const { error: resetError } = await backend.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    if (resetError) return setError(resetError.message);
    setResetSent(true);
  }

  return <AuthFrame><Card className="flex flex-col gap-6">
    <div><h1 className="headline text-2xl">Sign in to your workplace</h1><p className="mt-1 body-copy text-muted-foreground">Owner and staff use their own secure account.</p></div>
    {resetSent ? <div className="rounded-md bg-success-bg p-4 text-sm font-semibold text-success-text">Password reset email sent. Check your inbox.</div> : null}
    {error ? <ErrorText>{error}</ErrorText> : null}
    <form onSubmit={signIn} className="flex flex-col gap-4">
      <Field label="Email"><div className="relative"><Mail className="absolute left-4 top-3.5 size-4 text-primary" /><Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="pl-11" /></div></Field>
      <Field label="Password"><div className="relative"><LockKeyhole className="absolute left-4 top-3.5 size-4 text-primary" /><Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="pl-11" /></div></Field>
      <Button type="submit" size="lg" full loading={loading}>Continue <ArrowRight className="size-4" /></Button>
    </form>
    <button type="button" onClick={forgotPassword} className="mx-auto text-xs font-bold text-primary underline">Forgot password?</button>
    <div className="flex flex-col gap-3 border-t border-glass-border pt-4">
      <Link to="/register" search={{ code: "" }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-glass-border bg-card/70 text-sm font-bold text-primary"><Link2 className="size-4" />Join Your Workplace</Link>
      <Link to="/register" search={{ owner: true }} className="inline-flex items-center justify-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary"><BriefcaseBusiness className="size-4" />I own a business — Create new</Link>
    </div>
  </Card></AuthFrame>;
}

type Lookup = { kind: string; business_name: string; business_type: string; custom_business_type: string | null; full_name?: string; phone?: string; job_title?: string };

export function RegisterPage({ owner = false, initialCode = "", initialBusinessType }: { owner?: boolean; initialCode?: string; initialBusinessType?: BusinessType }) {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState(initialCode);
  const [workplace, setWorkplace] = useState<Lookup | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (owner && initialBusinessType) window.localStorage.setItem(BUSINESS_SELECTION_KEY, initialBusinessType);
  }, [owner, initialBusinessType]);

  useEffect(() => {
    if (owner || code.trim().length < 4) { setWorkplace(null); return; }
    const timer = window.setTimeout(() => {
      void backend.rpc("lookup_workplace", { _code: code.trim() }).then(({ data, error: lookupError }) => {
        if (!lookupError && data) {
          const lookup = data as unknown as Lookup;
          setWorkplace(lookup);
          if (lookup.full_name) setFullName((current) => current || lookup.full_name || "");
          if (lookup.phone) setPhone((current) => current || lookup.phone || "");
        } else setWorkplace(null);
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [code, owner]);

  async function register(event: FormEvent) {
    event.preventDefault(); setError(""); setLoading(true);
    if (!owner && !workplace) { setLoading(false); return setError("Enter a valid workplace code or invite link"); }
    const { data, error: signUpError } = await backend.auth.signUp({
      email: email.trim(), password,
      options: { data: { full_name: fullName.trim(), phone: phone.trim() }, emailRedirectTo: window.location.origin },
    });
    setLoading(false);
    if (signUpError) return setError(signUpError.message);
    if (!owner) window.localStorage.setItem("punch_join_code", code.trim());
    if (!data.session) return setConfirmed(true);
    const businessType = initialBusinessType ?? parseBusinessType(window.localStorage.getItem(BUSINESS_SELECTION_KEY));
    if (owner) await navigate({ to: "/setup", search: businessType ? { businessType } : {}, replace: true });
    else await navigate({ to: "/join", replace: true });
  }

  if (confirmed) return <AuthFrame><Card className="flex flex-col items-center gap-4 text-center">
    <div className="flex size-14 items-center justify-center rounded-full bg-success-bg text-success-text"><CheckCircle2 className="size-7" /></div>
    <h1 className="headline text-2xl">Check your email</h1>
    <p className="body-copy text-muted-foreground">We sent a confirmation link to <strong className="text-foreground">{email}</strong>. Confirm it, then sign in to {owner ? "create your business" : "join your workplace"}.</p>
    <Link to="/auth" className="inline-flex min-h-11 w-full items-center justify-center rounded-lg brand-gradient text-sm font-bold">I confirmed — Sign in</Link>
  </Card></AuthFrame>;

  return <AuthFrame><Card className="flex flex-col gap-6">
    <div><h1 className="headline text-2xl">{owner ? "Create your owner account" : "Create your staff account"}</h1><p className="mt-1 body-copy text-muted-foreground">{owner ? "Next, set up your business and invite your team." : "Join your workplace with the code or link from your Owner."}</p></div>
    {error ? <ErrorText>{error}</ErrorText> : null}
    <form onSubmit={register} className="flex flex-col gap-4">
      <Field label="Full Name"><div className="relative"><UserRound className="absolute left-4 top-3.5 size-4 text-primary" /><Input required minLength={2} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" className="pl-11" /></div></Field>
      <Field label="Phone Number"><div className="relative"><Phone className="absolute left-4 top-3.5 size-4 text-primary" /><Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="077 123 4567" className="pl-11" /></div></Field>
      <Field label="Email"><div className="relative"><Mail className="absolute left-4 top-3.5 size-4 text-primary" /><Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="pl-11" /></div></Field>
      <Field label="Password" hint="Use at least 6 characters"><div className="relative"><LockKeyhole className="absolute left-4 top-3.5 size-4 text-primary" /><Input type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="pl-11" /></div></Field>
      {!owner ? <Field label="Business Code or Invite Token"><div className="relative"><KeyRound className="absolute left-4 top-3.5 size-4 text-primary" /><Input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABC123" className="pl-11 uppercase" /></div></Field> : null}
      {workplace ? <div className="rounded-md border border-glass-border bg-success-bg p-3 text-sm text-success-text">Joining <strong>{workplace.business_name}</strong>{workplace.job_title ? ` as ${workplace.job_title}` : ""}</div> : null}
      <Button type="submit" size="lg" full loading={loading}>Create account <ArrowRight className="size-4" /></Button>
    </form>
    <div className="flex flex-col items-center gap-3 border-t border-glass-border pt-4">
      <Link to="/auth" className="text-sm font-bold text-primary">Back to Sign in</Link>
      <Link to="/register" search={owner ? { code: "" } : { owner: true }} className="text-xs font-bold text-muted-foreground">{owner ? "I am staff — Join with a code" : "I own a business — Create new"}</Link>
    </div>
  </Card></AuthFrame>;
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [valid, setValid] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => { setValid(new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery"); }, []);
  async function update(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError("");
    const { error: updateError } = await backend.auth.updateUser({ password });
    setLoading(false);
    if (updateError) return setError(updateError.message);
    toast.success("Password updated"); await navigate({ to: "/workspace", replace: true });
  }
  return <AuthFrame><Card className="flex flex-col gap-5"><div><h1 className="headline text-2xl">Choose a new password</h1><p className="mt-1 body-copy text-muted-foreground">This securely updates your PUNCH account.</p></div>
    {!valid ? <ErrorText>Open this page from the password recovery link in your email.</ErrorText> : <form onSubmit={update} className="space-y-4">{error ? <ErrorText>{error}</ErrorText> : null}<Field label="New Password"><Input type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} /></Field><Button type="submit" full loading={loading}>Update password</Button></form>}
  </Card></AuthFrame>;
}
