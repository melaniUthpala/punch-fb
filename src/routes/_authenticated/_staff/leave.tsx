import { createFileRoute } from "@tanstack/react-router";
import { StaffLeavePage } from "@/components/StaffLeaveSalary";
import { staffDataQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_staff/leave")({
  loader: ({ context }) => context.queryClient.ensureQueryData(staffDataQueryOptions),
  head: () => ({ meta: [{ title: "My Leave & Balance | PUNCH" }, { name: "description", content: "Request annual, casual or sick leave and track your owner’s decision." }, { property: "og:title", content: "My PUNCH Leave" }, { property: "og:description", content: "Request leave and view your private balance." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: StaffLeavePage,
});
