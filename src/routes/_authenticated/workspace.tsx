import { createFileRoute } from "@tanstack/react-router";
import { WorkspaceDecision } from "@/components/Onboarding";
import { workspaceQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/workspace")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  head: () => ({ meta: [{ title: "Your workplace | PUNCH" }, { name: "description", content: "Open your owner or staff workplace." }, { property: "og:title", content: "Your PUNCH workplace" }, { property: "og:description", content: "Continue to your workplace." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: WorkspaceDecision,
});
