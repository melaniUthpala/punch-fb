import { createFileRoute } from "@tanstack/react-router";
import { TermsPage } from "@/components/LegalPages";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms of Use | PUNCH" }, { name: "description", content: "Terms of use for the PUNCH attendance and payroll app." }] }),
  component: TermsPage,
});
