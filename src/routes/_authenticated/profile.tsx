import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/ProfilePage";
import { workspaceQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  head: () => ({ meta: [{ title: "My Profile | PUNCH" }, { name: "description", content: "Manage your PUNCH account name and contact details." }, { property: "og:title", content: "My PUNCH Profile" }, { property: "og:description", content: "Manage your workplace account details." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ProfilePage,
});
