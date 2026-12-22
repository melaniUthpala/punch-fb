import { createFileRoute } from "@tanstack/react-router";
import { StaffPunchPage } from "@/components/StaffPunchHistory";
import { staffDataQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_staff/punch")({
  loader: ({ context }) => context.queryClient.ensureQueryData(staffDataQueryOptions),
  head: () => ({ meta: [{ title: "Punch In & Out | PUNCH" }, { name: "description", content: "Punch in and out with your workplace GPS or QR rules." }, { property: "og:title", content: "PUNCH Staff Attendance" }, { property: "og:description", content: "Record your workday securely." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: StaffPunchPage,
});
