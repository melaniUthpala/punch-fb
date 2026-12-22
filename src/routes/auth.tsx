import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/AuthPages";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { next?: string } => typeof search["next"] === "string" ? { next: search["next"] } : {},
  head: () => ({ meta: [
    { title: "Sign in | PUNCH" },
    { name: "description", content: "Secure owner and staff sign in for your PUNCH workplace." },
    { property: "og:title", content: "Sign in to PUNCH" },
    { property: "og:description", content: "Access attendance, leave and payroll for your workplace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => {
    const { next } = Route.useSearch();
    return <AuthPage {...(next ? { next } : {})} />;
  },
});
