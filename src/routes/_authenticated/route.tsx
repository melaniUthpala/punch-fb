import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { backend } from "@/integrations/firebase/client";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    const { data, error } = await backend.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
  },
  component: Outlet,
});
