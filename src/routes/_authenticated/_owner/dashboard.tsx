import { createFileRoute } from "@tanstack/react-router";
import { OwnerDashboardPage } from "@/components/OwnerDashboardStaff";
import { ownerDataQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_owner/dashboard")({
  loader: ({ context }) => context.queryClient.ensureQueryData(ownerDataQueryOptions),
  head: () => ({ meta: [{ title: "Owner Dashboard | PUNCH" }, { name: "description", content: "Live staff attendance, approvals and workplace status." }, { property: "og:title", content: "PUNCH Owner Dashboard" }, { property: "og:description", content: "See today’s workplace attendance and approvals." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: OwnerDashboardPage,
});
