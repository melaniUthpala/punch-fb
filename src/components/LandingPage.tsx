import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, CalendarCheck2, Check, Clock3, Fingerprint, MapPin, QrCode, ShieldCheck, Smartphone, UsersRound, WalletCards } from "lucide-react";
import { backend } from "@/integrations/firebase/client";
import { Brand, BusinessPills } from "@/components/Brand";
import { Badge, Button, Card } from "@/components/ui";
import type { BusinessType } from "@/lib/domain";

export function LandingPage() {
  const [signedIn, setSignedIn] = useState(false);
  const [selectedType, setSelectedType] = useState<BusinessType | undefined>();
  const createSearch = { owner: true, ...(selectedType ? { businessType: selectedType } : {}) };
  useEffect(() => { void backend.auth.getUser().then(({ data }) => setSignedIn(Boolean(data.user))); }, []);
  return <div className="min-h-screen overflow-hidden">
    <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5"><Brand compact linked={false} />
      <div className="flex items-center gap-2"><Link to={signedIn ? "/workspace" : "/auth"} className="rounded-lg px-4 py-2 text-sm font-bold text-primary">{signedIn ? "My workplace" : "Sign in"}</Link><Link to="/register" search={createSearch} className="brand-gradient hidden rounded-lg px-4 py-2.5 text-sm font-bold sm:block">Create business</Link></div>
    </header>
    <main>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-10 lg:grid-cols-[1.08fr_.92fr] lg:pb-24 lg:pt-16">
        <div className="animate-enter">
          <Badge><BadgeCheck className="size-3.5" />Built for every Sri Lankan business</Badge>
          <h1 className="headline mt-5 max-w-2xl text-4xl leading-[1.08] sm:text-5xl lg:text-6xl">Every workday.<br /><span className="text-primary">One simple PUNCH.</span></h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground">Attendance, staff approvals, leave and private payroll — connected in one workplace app for shops, salons, hotels, pharmacies, factories and more.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row"><Link to="/register" search={createSearch} className="brand-gradient inline-flex min-h-13 items-center justify-center gap-2 rounded-lg px-6 text-sm font-bold">Create your business <ArrowRight className="size-4" /></Link><Link to="/register" search={{ code: "" }} className="inline-flex min-h-13 items-center justify-center gap-2 rounded-lg border border-glass-border bg-card/70 px-6 text-sm font-bold text-primary">Join as staff</Link></div>
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-muted-foreground"><span className="flex items-center gap-1.5"><Check className="size-4 text-success" />Monthly or yearly plans</span><span className="flex items-center gap-1.5"><Check className="size-4 text-success" />Private staff salaries</span><span className="flex items-center gap-1.5"><Check className="size-4 text-success" />GPS & QR ready</span></div>
        </div>
        <div className="relative mx-auto w-full max-w-[390px]">
          <div className="absolute -inset-8 -z-10 rounded-full bg-primary/10 blur-3xl" />
          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between"><div><p className="text-xs text-muted-foreground">Welcome to</p><h2 className="headline text-xl">Your Business</h2></div><Badge tone="success"><MapPin className="size-3" />Workplace ready</Badge></div>
            <div className="my-8 text-center"><p className="number headline text-5xl tracking-tight">08:02:14</p><p className="mt-2 text-sm font-bold text-primary">AM • Start of workday</p></div>
            <div className="grid grid-cols-2 gap-3"><div className="brand-gradient flex min-h-14 items-center justify-center gap-2 rounded-lg text-sm font-bold"><Fingerprint className="size-5" />PUNCH IN</div><div className="flex min-h-14 items-center justify-center gap-2 rounded-lg border border-danger-border bg-card text-sm font-bold text-danger"><Clock3 className="size-5" />PUNCH OUT</div></div>
            <div className="mt-5 rounded-md bg-success-bg p-3 text-center text-xs font-bold text-success-text">Ready to punch • Your workplace, your rules</div>
          </Card>
          <div className="glass-card absolute -bottom-6 -right-2 flex items-center gap-3 p-3 sm:-right-8"><div className="flex size-10 items-center justify-center rounded-md bg-primary-container text-on-primary-container"><QrCode className="size-5" /></div><div><p className="text-xs font-extrabold">Your own QR</p><p className="text-[10px] text-muted-foreground">PUNCH-YOUR-BUSINESS</p></div></div>
        </div>
      </section>

      <section className="border-y border-glass-border bg-card/35 py-10 backdrop-blur"><div className="mx-auto max-w-6xl px-5"><p className="text-center text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">One product. Your business identity.</p><div className="mt-5"><BusinessPills {...(selectedType ? { selected: selectedType } : {})} onSelect={setSelectedType} /></div><p className="mt-4 text-center text-sm text-muted-foreground">Another kind of business? Choose Other and make it your own.</p></div></section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
        <div className="mx-auto max-w-2xl text-center"><Badge>From setup to salary</Badge><h2 className="headline mt-4 text-3xl sm:text-4xl">A process everyone understands.</h2><p className="mt-3 body-copy text-muted-foreground">Owner and staff see different screens, connected to the same live workplace.</p></div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { icon: UsersRound, step: "01", title: "Owner sets up", copy: "Create your business, choose its type, set shift rules and send each staff member a WhatsApp invite." },
            { icon: Smartphone, step: "02", title: "Staff joins & punches", copy: "Staff register from the link, get approved, then punch in and out with your GPS or QR rules." },
            { icon: WalletCards, step: "03", title: "Leave becomes payroll", copy: "Approve leave, add OT and bonus, then release each salary privately at month end." },
          ].map(({ icon: Icon, step, title, copy }) => <Card key={step}><div className="flex items-center justify-between"><div className="flex size-11 items-center justify-center rounded-lg bg-primary-container text-on-primary-container"><Icon className="size-5" /></div><span className="headline text-3xl text-primary/25">{step}</span></div><h3 className="headline mt-5 text-xl">{title}</h3><p className="mt-2 body-copy text-muted-foreground">{copy}</p></Card>)}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20"><Card className="relative overflow-hidden p-7 text-center sm:p-12"><div className="absolute inset-0 -z-10 bg-primary/5" /><ShieldCheck className="mx-auto size-9 text-primary" /><h2 className="headline mx-auto mt-4 max-w-xl text-3xl">Your business name. Your colors. Your team.</h2><p className="mx-auto mt-3 max-w-xl body-copy text-muted-foreground">PUNCH adapts to your business type without locking you into someone else's workflow.</p><div className="mx-auto mt-6 flex w-fit flex-col gap-3 sm:flex-row"><Link to="/register" search={createSearch} className="brand-gradient inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-6 text-sm font-bold">Start with PUNCH <ArrowRight className="size-4" /></Link><Link to="/auth" className="inline-flex min-h-12 items-center justify-center rounded-lg border border-glass-border bg-card px-6 text-sm font-bold">Owner sign in</Link></div></Card></section>
    </main>
    <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 border-t border-glass-border px-5 py-6 text-xs text-muted-foreground sm:flex-row"><span>© 2026 PUNCH. Made for Sri Lankan workplaces. <Link to="/privacy" className="ml-2 underline">Privacy</Link> <Link to="/terms" className="ml-2 underline">Terms</Link></span><span className="flex items-center gap-1.5"><CalendarCheck2 className="size-4 text-primary" />Attendance • Leave • Payroll</span></footer>
  </div>;
}
