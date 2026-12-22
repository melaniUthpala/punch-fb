import { createFileRoute } from "@tanstack/react-router";
import { StaffManagementPage } from "@/components/OwnerDashboardStaff";
import { ownerDataQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_owner/staff")({
  loader: ({ context }) => context.queryClient.ensureQueryData(ownerDataQueryOptions),
  head: () => ({ meta: [{ title: "Staff & Approvals | PUNCH" }, { name: "description", content: "Invite staff, share WhatsApp links and approve workplace accounts." }, { property: "og:title", content: "Manage PUNCH Staff" }, { property: "og:description", content: "Create staff invitations and approve registrations." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: StaffManagementPage,
});
