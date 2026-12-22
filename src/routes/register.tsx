import { createFileRoute } from "@tanstack/react-router";
import { RegisterPage } from "@/components/AuthPages";
import { parseBusinessType } from "@/lib/business-selection";
import type { BusinessType } from "@/lib/domain";

export const Route = createFileRoute("/register")({
  validateSearch: (search: Record<string, unknown>): { owner?: boolean; code?: string; businessType?: BusinessType } => ({
    ...(search["owner"] === true || search["owner"] === "true" ? { owner: true } : {}),
    ...(typeof search["code"] === "string" ? { code: search["code"] } : {}),
    ...(parseBusinessType(search["businessType"]) ? { businessType: parseBusinessType(search["businessType"]) as BusinessType } : {}),
  }),
  head: () => ({ meta: [
    { title: "Create an account | PUNCH" },
    { name: "description", content: "Register as a business owner or join your workplace as staff." },
    { property: "og:title", content: "Join PUNCH" },
    { property: "og:description", content: "Create your business or join your workplace with an invite." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => {
    const { owner, code, businessType } = Route.useSearch();
    return <RegisterPage {...(owner ? { owner } : {})} {...(code ? { initialCode: code } : {})} {...(businessType ? { initialBusinessType: businessType } : {})} />;
  },
});
