import { useEffect, useState } from "react";
import { Fingerprint } from "lucide-react";
import { backend } from "@/integrations/firebase/client";
import type { Business } from "@/lib/domain";
import { initials } from "@/lib/domain";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "size-10 rounded-md",
  md: "size-11 rounded-lg",
  lg: "size-16 rounded-xl",
  xl: "size-20 rounded-xl",
};

const icons = { sm: "size-5", md: "size-6", lg: "size-8", xl: "size-9" };

export function BusinessLogo({
  business,
  size = "md",
  className,
}: {
  business: Pick<Business, "name" | "logo_url">;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setUrl(null);
    if (!business.logo_url) return () => { active = false; };
    void backend.storage.from("business-logos").createSignedUrl(business.logo_url, 3600).then(({ data, error }) => {
      if (active && !error) setUrl(data.signedUrl);
    });
    return () => { active = false; };
  }, [business.logo_url]);

  if (business.logo_url && url) {
    return <img src={url} alt={`${business.name} logo`} className={cn("shrink-0 border border-glass-border bg-card object-contain p-1", sizes[size], className)} />;
  }

  if (business.logo_url) {
    return <div aria-label={`${business.name} logo`} className={cn("flex shrink-0 items-center justify-center bg-primary-container font-bold text-on-primary-container", sizes[size], className)}>{initials(business.name)}</div>;
  }

  return <div aria-label={`${business.name} logo`} className={cn("brand-gradient flex shrink-0 items-center justify-center", sizes[size], className)}><Fingerprint className={icons[size]} /></div>;
}
