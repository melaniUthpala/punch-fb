import { createFileRoute } from "@tanstack/react-router";
import { OwnerLeavePage } from "@/components/OwnerLeaveSalary";
import { ownerDataQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_owner/leave-inbox")({
  loader: ({ context }) => context.queryClient.ensureQueryData(ownerDataQueryOptions),
  head: () => ({ meta: [{ title: "Leave Inbox | PUNCH" }, { name: "description", content: "Review staff leave requests and choose paid or unpaid approval." }, { property: "og:title", content: "PUNCH Leave Inbox" }, { property: "og:description", content: "Approve or reject staff leave requests." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: OwnerLeavePage,
});
