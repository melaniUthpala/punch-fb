import { useEffect, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Bell, CalendarDays, ChevronRight, ClipboardCheck, CircleDollarSign, Clock3, Fingerprint, History, LayoutDashboard, LogOut, Settings, UserRound, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/integrations/firebase/client";
import { businessTypeConfig } from "@/lib/domain";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { ownerDataQueryOptions } from "@/lib/queries";
import { StatusBanners } from "@/components/StatusBanners";
import { BusinessLogo } from "@/components/BusinessLogo";
import { workspaceQueryOptions } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui";

const ownerLinks = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/staff", label: "Staff", icon: UsersRound },
  { to: "/attendance", label: "Attendance", icon: ClipboardCheck },
  { to: "/leave-inbox", label: "Leave", icon: CalendarDays },
  { to: "/salary", label: "Salary", icon: CircleDollarSign },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;
const staffLinks = [
  { to: "/punch", label: "Punch", icon: Clock3 },
  { to: "/history", label: "History", icon: History },
  { to: "/leave", label: "Leave", icon: CalendarDays },
  { to: "/salary-slip", label: "Salary", icon: CircleDollarSign },
  { to: "/profile", label: "Profile", icon: UserRound },
] as const;

export function AppShell({ children, mode }: { children: ReactNode; mode: "owner" | "staff" }) {
  const { data: workspace } = useSuspenseQuery(workspaceQueryOptions);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const business = workspace.business;
  const type = businessTypeConfig(business);
  const BusinessIcon = type.icon;
  const links = mode === "owner" ? ownerLinks : staffLinks;
  const bottomLinks = links.filter((link) => !(mode === "owner" && link.to === "/settings")); // phone: 5 tabs, Settings opens from the logo
  const ownerSummary = useQuery({ ...ownerDataQueryOptions, enabled: mode === "owner" });
  const pendingLeaves = ownerSummary.data?.leaves.filter((l) => l.status === "pending").length ?? 0;
  const pendingTotal = pendingLeaves + (ownerSummary.data?.staff.filter((s) => s.status === "pending").length ?? 0);

  useEffect(() => {
    document.documentElement.dataset["businessTheme"] = business?.business_type ?? "other";
    return () => { delete document.documentElement.dataset["businessTheme"]; };
  }, [business?.business_type]);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await backend.auth.signOut();
    toast.success("Signed out");
    await navigate({ to: "/auth", replace: true });
  }

  if (!business) return <>{children}</>;
  return <div className="mx-auto min-h-screen max-w-[1440px] lg:grid lg:grid-cols-[260px_1fr]">
    <aside className="glass-card sticky top-4 m-4 hidden h-[calc(100vh-32px)] flex-col justify-between p-5 lg:flex">
      <div>
        <Link to={mode === "owner" ? "/dashboard" : "/punch"} className="flex items-center gap-3">
          <BusinessLogo business={business} />
          <div className="min-w-0"><span className="headline block truncate text-xl">{business.logo_url ? business.name : "PUNCH"}</span><span className="block truncate text-xs text-muted-foreground">{business.logo_url ? type.label : business.name}</span></div>
        </Link>
        <nav className="mt-8 flex flex-col gap-2" aria-label={`${mode} navigation`}>
          {links.map(({ to, label, icon: Icon }) => <Link key={to} to={to} activeOptions={{ exact: true }} activeProps={{ className: "brand-gradient" }} className="flex min-h-12 items-center gap-3 rounded-lg px-4 py-3 text-sm font-bold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground">
            <Icon className="size-5" /><span>{label}{label === "Leave" && pendingLeaves ? ` (${pendingLeaves})` : ""}</span>
          </Link>)}
        </nav>
      </div>
      <div className="space-y-3">
        <div className="surface-row flex items-center gap-3 p-3">
          <ProfileAvatar name={workspace.profile.full_name} path={workspace.profile.avatar_url} size="sm" />
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{workspace.profile.full_name}</p><p className="text-xs capitalize text-muted-foreground">{mode === "owner" ? "Owner access" : workspace.membership?.job_title ?? type.staffLabel}</p></div>
          <button onClick={signOut} aria-label="Sign out" className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground"><LogOut className="size-4" /></button>
        </div>
        <p className="text-center text-[11px] text-muted-foreground">Private • Secure • {type.label}</p>
      </div>
    </aside>

    <div className="min-w-0">
      <header className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-3 px-5 pb-2 pt-5 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {mode === "owner" ? <Link to="/settings" aria-label="Settings" className="relative lg:hidden"><BusinessLogo business={business} size="sm" /><span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-white ring-2 ring-white"><Settings className="size-3" /></span></Link> : <div className="lg:hidden"><BusinessLogo business={business} size="sm" /></div>}
          <div className="min-w-0"><p className="truncate text-sm font-extrabold lg:hidden">Hi {workspace.profile.full_name.split(" ")[0]}</p><p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground"><BusinessIcon className="size-4 shrink-0 text-primary" /><span className="truncate">Welcome to {business.name}</span></p></div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Badge><BusinessIcon className="size-3.5" />{type.label}</Badge>
          <Link to={mode === "owner" ? "/leave-inbox" : "/leave"} aria-label="Notifications" className="surface-row relative flex size-10 items-center justify-center rounded-full text-primary"><Bell className="size-4" />{pendingTotal ? <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{pendingTotal}</span> : null}</Link>
          <button onClick={signOut} aria-label="Sign out" className="surface-row flex size-10 items-center justify-center rounded-full text-primary lg:hidden"><LogOut className="size-4" /></button>
        </div>
      </header>
      <StatusBanners />
      {children}
    </div>

    <nav aria-label={`${mode} bottom navigation`} className="glass-card fixed bottom-3 left-3 right-3 z-40 mx-auto flex max-w-[520px] items-center justify-around rounded-xl px-1.5 py-2 lg:hidden">
      {bottomLinks.map(({ to, label, icon: Icon }) => <Link key={to} to={to} activeOptions={{ exact: true }} activeProps={{ className: "bg-primary-container text-on-primary-container" }} className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-md px-1 py-1.5 text-[10px] font-bold text-muted-foreground">
        <Icon className="size-5" /><span className="truncate">{label}{label === "Leave" && pendingLeaves ? ` (${pendingLeaves})` : ""}</span>
      </Link>)}
    </nav>
  </div>;
}

export function SimpleTopBar({ title, backTo }: { title: string; backTo: string }) {
  return <header className="mx-auto flex w-full max-w-lg items-center gap-3 px-5 pt-6"><Link to={backTo} className="glass-card flex size-11 items-center justify-center rounded-full"><ChevronRight className="size-5 rotate-180" /></Link><h1 className="headline text-xl">{title}</h1></header>;
}

export function LoadingScreen() {
  return <div className="flex min-h-screen items-center justify-center"><div className="glass-card flex items-center gap-3 p-5"><Fingerprint className="size-6 animate-pulse text-primary" /><span className="text-sm font-bold">Loading your workplace…</span></div></div>;
}
