import { createFileRoute } from "@tanstack/react-router";
import { OwnerAttendancePage } from "@/components/OwnerAttendance";
import { auditLogsQueryOptions, ownerDataQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_owner/attendance")({
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(ownerDataQueryOptions), context.queryClient.ensureQueryData(auditLogsQueryOptions)]),
  head: () => ({ meta: [{ title: "Attendance | PUNCH" }, { name: "description", content: "Review attendance and correct missed punches with a permanent change history." }] }),
  component: OwnerAttendancePage,
});
