import { forwardRef, useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-3 label transition-all duration-150 active:scale-[0.98] disabled:active:scale-100",
  {
    variants: {
      variant: {
        primary: "brand-gradient hover:opacity-95",
        secondary: "surface-row text-primary hover:bg-card",
        danger: "border border-danger-border bg-danger-bg text-danger hover:bg-danger/10",
        ghost: "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        success: "border border-glass-border bg-success-bg text-success-text hover:opacity-90",
      },
      size: {
        default: "min-h-11 px-5 py-3",
        sm: "min-h-9 rounded-md px-3 py-2 text-xs",
        lg: "min-h-13 px-6 py-4 text-[15px]",
        icon: "size-11 rounded-full p-0",
      },
      full: { true: "w-full", false: "" },
    },
    defaultVariants: { variant: "primary", size: "default", full: false },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & {
  icon?: LucideIcon;
  loading?: boolean;
};
export function Button({ className, variant, size, full, icon: Icon, loading, children, disabled, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size, full }), className)} disabled={disabled || loading} {...props}>
    {loading ? <LoaderCircle className="size-4 animate-spin" /> : Icon ? <Icon className="size-4" /> : null}
    {children}
  </button>;
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cn("field", className)} {...props} />;
});
export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("field", className)} {...props}>{children}</select>;
}
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("field min-h-24 resize-y", className)} {...props} />;
}
export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return <label className={cn("flex min-w-0 flex-col gap-1.5", className)}>
    <span className="label text-muted-foreground">{label}</span>
    {children}
    {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
  </label>;
}
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("glass-card p-5 sm:p-6", className)}>{children}</section>;
}
export function Badge({ children, tone = "primary", className }: { children: ReactNode; tone?: "primary" | "success" | "warning" | "danger" | "neutral"; className?: string }) {
  const tones = {
    primary: "bg-primary-container text-on-primary-container",
    success: "bg-success-bg text-success-text",
    warning: "bg-warning-bg text-warning-text",
    danger: "bg-danger-bg text-danger",
    neutral: "bg-secondary text-secondary-foreground",
  };
  return <span className={cn("inline-flex w-fit items-center gap-1 rounded-full border border-glass-border px-3 py-1 label whitespace-nowrap", tones[tone], className)}>{children}</span>;
}
export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (checked: boolean) => void; label: string; description?: string }) {
  return <div className="surface-row flex items-center justify-between gap-4 p-4">
    <div><p className="text-sm font-bold">{label}</p>{description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}</div>
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cn("relative h-7 w-12 shrink-0 rounded-full border transition-colors", checked ? "border-primary bg-primary" : "bg-secondary")}>
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-card shadow transition-transform", checked ? "translate-x-6" : "translate-x-0.5")} />
    </button>
  </div>;
}
export function PageHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:justify-between">
    <div className="min-w-0"><h1 className="headline text-2xl sm:text-3xl">{title}</h1><p className="mt-1 body-copy text-muted-foreground">{subtitle}</p></div>
    {action ? <div className="shrink-0">{action}</div> : null}
  </header>;
}
export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center px-5 py-10 text-center">
    <div className="mb-4 flex size-12 items-center justify-center rounded-md bg-primary-container text-on-primary-container"><Icon className="size-6" /></div>
    <h2 className="text-lg font-extrabold">{title}</h2><p className="mt-1 max-w-sm body-copy text-muted-foreground">{description}</p>{action ? <div className="mt-5">{action}</div> : null}
  </div>;
}
export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);
  if (!mounted) return null;
  return createPortal(<div className="fixed inset-0 z-50 flex items-start justify-center bg-foreground/25 px-3 py-4 backdrop-blur-sm sm:px-6 sm:py-8" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="glass-card animate-enter max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain bg-card p-5 sm:max-h-[calc(100dvh-4rem)] sm:p-6">
      <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><h2 className="headline text-xl">{title}</h2><Button variant="ghost" size="sm" onClick={onClose}>Close</Button></div>
      {children}
    </div>
  </div>, document.body);
}
export function ErrorText({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-md border border-danger-border bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">{children}</p>;
}
