import { createFileRoute } from "@tanstack/react-router";
import { JoinWorkplacePage } from "@/components/Onboarding";

export const Route = createFileRoute("/_authenticated/join")({
  validateSearch: (search: Record<string, unknown>): { code?: string } => typeof search["code"] === "string" ? { code: search["code"] } : {},
  head: () => ({ meta: [{ title: "Join your workplace | PUNCH" }, { name: "description", content: "Use your owner’s business code or invitation to join PUNCH." }, { property: "og:title", content: "Join your PUNCH workplace" }, { property: "og:description", content: "Request access to your workplace." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <JoinWorkplacePage {...(Route.useSearch().code ? { initialCode: Route.useSearch().code! } : {})} />,
});
