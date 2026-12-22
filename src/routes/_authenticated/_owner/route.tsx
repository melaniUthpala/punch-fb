import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { getWorkspace } from "@/lib/punch.functions";
import { workspaceQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_owner")({
  beforeLoad: async () => {
    const workspace = await getWorkspace();
    if (!workspace.role && !workspace.membership) throw redirect({ to: "/setup" });
    if (workspace.role === "staff") throw redirect({ to: workspace.membership?.status === "approved" ? "/punch" : "/pending" });
    if (!workspace.business) throw redirect({ to: "/setup" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(workspaceQueryOptions),
  component: () => <AppShell mode="owner"><Outlet /></AppShell>,
});
