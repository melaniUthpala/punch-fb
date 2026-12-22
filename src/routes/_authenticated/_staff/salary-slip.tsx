import { createFileRoute } from "@tanstack/react-router";
import { StaffSalaryPage } from "@/components/StaffLeaveSalary";
import { staffDataQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_staff/salary-slip")({
  loader: ({ context }) => context.queryClient.ensureQueryData(staffDataQueryOptions),
  head: () => ({ meta: [{ title: "My Private Salary Slip | PUNCH" }, { name: "description", content: "View your own owner-released salary breakdown and keep a copy." }, { property: "og:title", content: "My PUNCH Salary Slip" }, { property: "og:description", content: "Your private released salary details." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: StaffSalaryPage,
});
