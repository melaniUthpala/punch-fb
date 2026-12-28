import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BriefcaseBusiness, CheckCircle2, Eye, EyeOff, Fingerprint, KeyRound, Link2, LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/integrations/firebase/client";
import { Button, Card, ErrorText, Field, Input } from "@/components/ui";
import { BUSINESS_SELECTION_KEY, parseBusinessType } from "@/lib/business-selection";
import type { BusinessType } from "@/lib/domain";

function AuthFrame({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-dvh items-center justify-center px-4 py-3">
    <div className="w-full max-w-[420px]">{children}</div>
  </main>;
}

// Logo lives inside the card; tagline/subtitles hide on short screens so the form fits without scrolling.
const SHORT = "[@media(max-height:700px)]:hidden";
const ICON = "absolute left-4 top-1/2 size-4 -translate-y-1/2 text-primary";
const INPUT = "py-2 pl-11 sm:py-2.5";

function AuthBrand() {
  return <div className="flex flex-col items-center text-center">
    <div className="brand-gradient flex size-12 items-center justify-center rounded-xl"><Fingerprint className="size-6" /></div>
    <span className="headline mt-1.5 block text-2xl leading-none">PUNCH</span>
    <span className={`mt-1 block text-[11px] leading-tight text-muted-foreground ${SHORT}`}>Staff Attendance & Salary for Sri Lankan Businesses</span>
  </div>;
}

function AuthHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return <div><h1 className="headline text-xl">{title}</h1><p className={`mt-0.5 text-[13px] text-muted-foreground ${SHORT}`}>{subtitle}</p></div>;
}

function PasswordField({ value, onChange, autoComplete, minLength }: { value: string; onChange: (value: string) => void; autoComplete: string; minLength?: number }) {
  const [show, setShow] = useState(false);
  return <div className="relative">
    <LockKeyhole className={ICON} />
    <Input type={show ? "text" : "password"} autoComplete={autoComplete} minLength={minLength} required value={value} onChange={(e) => onChange(e.target.value)} placeholder="••••••••" className={`${INPUT} pr-11`} />
    <button type="button" onClick={() => setShow((current) => !current)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:text-primary">
      {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
    </button>
  </div>;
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

  return <AuthFrame><Card className="flex flex-col gap-3 p-4 sm:p-5">
    <AuthBrand />
    <AuthHeading title="Sign in to your workplace" subtitle="Owner and staff use their own secure account." />
    {resetSent ? <div className="rounded-md bg-success-bg p-3 text-sm font-semibold text-success-text">Password reset email sent. Check your inbox.</div> : null}
    {error ? <ErrorText>{error}</ErrorText> : null}
    <form onSubmit={signIn} className="flex flex-col gap-2.5">
      <Field label="Email"><div className="relative"><Mail className={ICON} /><Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={INPUT} /></div></Field>
      <Field label="Password"><PasswordField value={password} onChange={setPassword} autoComplete="current-password" /></Field>
      <Button type="submit" full loading={loading}>Continue <ArrowRight className="size-4" /></Button>
    </form>
    <button type="button" onClick={forgotPassword} className="mx-auto text-xs font-bold text-primary underline">Forgot password?</button>
    <div className="flex flex-col items-center gap-2 pt-1">
      <Link to="/register" search={{ code: "" }} className="inline-flex items-center justify-center gap-2 text-sm font-bold text-primary"><Link2 className="size-4" />Join Your Workplace</Link>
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
    <AuthBrand />
    <div className="flex size-14 items-center justify-center rounded-full bg-success-bg text-success-text"><CheckCircle2 className="size-7" /></div>
    <h1 className="headline text-2xl">Check your email</h1>
    <p className="body-copy text-muted-foreground">We sent a confirmation link to <strong className="text-foreground">{email}</strong>. Confirm it, then sign in to {owner ? "create your business" : "join your workplace"}.</p>
    <Link to="/auth" className="inline-flex min-h-11 w-full items-center justify-center rounded-lg brand-gradient text-sm font-bold">I confirmed — Sign in</Link>
  </Card></AuthFrame>;

  return <AuthFrame><Card className="flex flex-col gap-3 p-4 sm:p-5">
    <AuthBrand />
    <AuthHeading title={owner ? "Create your owner account" : "Create your staff account"} subtitle={owner ? "Next, set up your business and invite your team." : "Join your workplace with the code or link from your Owner."} />
    {error ? <ErrorText>{error}</ErrorText> : null}
    <form onSubmit={register} className="flex flex-col gap-2.5">
      <div className="flex flex-col gap-2.5">
        <Field label="Full Name"><div className="relative"><UserRound className={ICON} /><Input required minLength={2} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" className={INPUT} /></div></Field>
        <Field label="Phone Number"><div className="relative"><Phone className={ICON} /><Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="077 123 4567" className={INPUT} /></div></Field>
        <Field label="Email"><div className="relative"><Mail className={ICON} /><Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={INPUT} /></div></Field>
        <Field label="Password" hint="Use at least 6 characters"><PasswordField value={password} onChange={setPassword} autoComplete="new-password" minLength={6} /></Field>
      </div>
      {!owner ? <Field label="Business Code or Invite Token"><div className="relative"><KeyRound className={ICON} /><Input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABC123" className={`${INPUT} uppercase`} /></div></Field> : null}
      {workplace ? <div className="rounded-md border border-glass-border bg-success-bg px-3 py-2 text-sm text-success-text">Joining <strong>{workplace.business_name}</strong>{workplace.job_title ? ` as ${workplace.job_title}` : ""}</div> : null}
      <Button type="submit" full loading={loading}>Create account <ArrowRight className="size-4" /></Button>
    </form>
    <div className="flex flex-col items-center gap-1.5 pt-1">
      <Link to="/auth" className="text-sm font-bold text-primary">Back to Sign in</Link>
      <Link to="/register" search={owner ? { code: "" } : { owner: true }} className="text-xs font-bold text-foreground/80">{owner ? "I am staff — Join with a code" : <>I own a business — <span className="text-primary">Create new</span></>}</Link>
      <p className={`text-center text-[11px] text-muted-foreground ${SHORT}`}>By signing up you agree to the <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy Policy</Link>.</p>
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
  return <AuthFrame><Card className="flex flex-col gap-4"><AuthBrand /><div><h1 className="headline text-2xl">Choose a new password</h1><p className="mt-1 body-copy text-muted-foreground">This securely updates your PUNCH account.</p></div>
    {!valid ? <ErrorText>Open this page from the password recovery link in your email.</ErrorText> : <form onSubmit={update} className="space-y-4">{error ? <ErrorText>{error}</ErrorText> : null}<Field label="New Password"><Input type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} /></Field><Button type="submit" full loading={loading}>Update password</Button></form>}
  </Card></AuthFrame>;
}
