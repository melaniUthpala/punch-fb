import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MailWarning, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/integrations/firebase/client";
import { Button } from "@/components/ui";

function OfflineBanner() {
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true), down = () => setOnline(false);
    window.addEventListener("online", up); window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, []);
  if (online) return null;
  return <div className="surface-row flex items-center gap-3 border border-warning/40 p-3 text-sm"><WifiOff className="size-5 shrink-0 text-warning" /><span>You are offline. Punches are saved on this phone and sync automatically when the internet returns.</span></div>;
}

const maskEmail = (email: string) => { const [name = "", domain = ""] = email.split("@"); return domain ? `${name.slice(0, Math.max(1, Math.min(3, name.length - 1)))}…@${domain}` : email; };

function VerifyEmailBanner() {
  const status = useQuery({ queryKey: ["email-verified"], queryFn: () => backend.auth.emailStatus(), staleTime: 60000, networkMode: "always" });
  if (!status.data || status.data.verified) return null;
  async function resend() { const { error } = await backend.auth.sendVerification(); if (error) toast.error(error.message); else toast.success("Verification email sent. Check your inbox (and spam)."); }
  return <div className="surface-row flex flex-wrap items-center gap-x-3 gap-y-2 border border-warning/40 p-3 text-sm">
    <MailWarning className="size-5 shrink-0 text-warning" />
    <div className="min-w-0 flex-1"><p className="font-bold leading-tight">Verify your email</p><p className="truncate text-xs text-muted-foreground">{maskEmail(status.data.email)}</p></div>
    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
      <Button type="button" size="sm" variant="secondary" onClick={() => void resend()}>Resend</Button>
      <Button type="button" size="sm" variant="secondary" onClick={() => void status.refetch()}>I have verified</Button>
    </div>
  </div>;
}

export function StatusBanners() {
  return <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-2 px-5 empty:hidden lg:px-8"><OfflineBanner /><VerifyEmailBanner /></div>;
}
