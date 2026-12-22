import { createFileRoute } from "@tanstack/react-router";
import { OwnerSalaryPage } from "@/components/OwnerLeaveSalary";
import { ownerDataQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_owner/salary")({
  loader: ({ context }) => context.queryClient.ensureQueryData(ownerDataQueryOptions),
  head: () => ({ meta: [{ title: "Private Staff Payroll | PUNCH" }, { name: "description", content: "Calculate salaries from attendance and paid leave, add OT and bonus, then release privately." }, { property: "og:title", content: "PUNCH Private Payroll" }, { property: "og:description", content: "Prepare and release private staff salary slips." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: OwnerSalaryPage,
});
