import { createFileRoute } from "@tanstack/react-router";
import { BusinessSetupPage } from "@/components/Onboarding";
import { parseBusinessType } from "@/lib/business-selection";
import type { BusinessType } from "@/lib/domain";

export const Route = createFileRoute("/_authenticated/setup")({
  validateSearch: (search: Record<string, unknown>): { businessType?: BusinessType } => {
    const businessType = parseBusinessType(search["businessType"]);
    return businessType ? { businessType } : {};
  },
  head: () => ({ meta: [{ title: "Set up your business | PUNCH" }, { name: "description", content: "Configure your business type, work hours, late grace and punch methods." }, { property: "og:title", content: "Set up your PUNCH business" }, { property: "og:description", content: "Create a workplace that matches your business." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => {
    const { businessType } = Route.useSearch();
    return <BusinessSetupPage {...(businessType ? { initialBusinessType: businessType } : {})} />;
  },
});
