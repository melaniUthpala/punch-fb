import { createFileRoute } from "@tanstack/react-router";
import { OwnerSettingsPage } from "@/components/OwnerSettings";
import { ownerDataQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_owner/settings")({
  loader: ({ context }) => context.queryClient.ensureQueryData(ownerDataQueryOptions),
  head: () => ({ meta: [{ title: "Business Settings & Backup | PUNCH" }, { name: "description", content: "Manage business branding, shifts, GPS/QR rules, leave limits and download a full backup." }, { property: "og:title", content: "PUNCH Business Settings" }, { property: "og:description", content: "Control your workplace rules and download your data." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: OwnerSettingsPage,
});
