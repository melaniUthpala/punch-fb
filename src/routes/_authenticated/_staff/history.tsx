import { createFileRoute } from "@tanstack/react-router";
import { StaffHistoryPage } from "@/components/StaffPunchHistory";
import { staffDataQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_staff/history")({
  loader: ({ context }) => context.queryClient.ensureQueryData(staffDataQueryOptions),
  head: () => ({ meta: [{ title: "My Attendance History | PUNCH" }, { name: "description", content: "Review your own daily punch times, late status and completed days." }, { property: "og:title", content: "My PUNCH Attendance" }, { property: "og:description", content: "Your private attendance history." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: StaffHistoryPage,
});
