import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { getWorkspace } from "@/lib/punch.functions";
import { workspaceQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_staff")({
  beforeLoad: async () => {
    const workspace = await getWorkspace();
    if (workspace.role === "owner") throw redirect({ to: "/dashboard" });
    if (!workspace.membership) throw redirect({ to: "/join", search: {} });
    if (workspace.membership.status !== "approved") throw redirect({ to: "/pending" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  component: () => <AppShell mode="staff"><Outlet /></AppShell>,
});
