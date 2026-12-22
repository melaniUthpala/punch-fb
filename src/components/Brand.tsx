import { Fingerprint } from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { BUSINESS_TYPES, type BusinessType } from "@/lib/domain";
import { BUSINESS_SELECTION_KEY } from "@/lib/business-selection";
import { Button } from "@/components/ui";

export function Brand({ compact = false, linked = true }: { compact?: boolean; linked?: boolean }) {
  const content = <div className={cn("flex items-center gap-3", compact ? "flex-row" : "flex-col")}>
    <div className={cn("brand-gradient flex items-center justify-center rounded-lg", compact ? "size-11" : "size-16")}>
      <Fingerprint className={compact ? "size-6" : "size-8"} />
    </div>
    <div className={compact ? "text-left" : "text-center"}>
      <span className={cn("headline block", compact ? "text-xl" : "text-3xl")}>PUNCH</span>
      {!compact ? <span className="mt-1 block body-copy text-muted-foreground">Staff Attendance & Salary for Sri Lankan Businesses</span> : null}
    </div>
  </div>;
  return linked ? <Link to="/" aria-label="PUNCH home">{content}</Link> : content;
}

export function BusinessPills({ selected, onSelect }: { selected?: BusinessType; onSelect?: (type: BusinessType) => void }) {
  const navigate = useNavigate();
  function choose(type: BusinessType) {
    window.localStorage.setItem(BUSINESS_SELECTION_KEY, type);
    if (onSelect) onSelect(type);
    else void navigate({ to: "/register", search: { owner: true, businessType: type } });
  }
  return <div role="group" aria-label="Business types" className="flex flex-wrap items-center justify-center gap-2">{BUSINESS_TYPES.map(({ value, label, icon }) => <Button key={value} type="button" icon={icon} size="sm" variant={selected === value ? "primary" : "secondary"} aria-pressed={selected === value} onClick={() => choose(value)} className="min-h-10 rounded-full border border-glass-border px-3 py-1.5 backdrop-blur">{label}</Button>)}</div>;
}
