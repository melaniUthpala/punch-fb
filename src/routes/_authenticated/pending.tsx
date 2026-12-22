import { createFileRoute } from "@tanstack/react-router";
import { PendingApprovalPage } from "@/components/Onboarding";
import { workspaceQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/pending")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  head: () => ({ meta: [{ title: "Approval status | PUNCH" }, { name: "description", content: "Check your workplace owner approval status." }, { property: "og:title", content: "PUNCH approval status" }, { property: "og:description", content: "Your owner must approve your staff account." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: PendingApprovalPage,
});
