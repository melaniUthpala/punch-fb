import { createFileRoute } from "@tanstack/react-router";
import { PrivacyPage } from "@/components/LegalPages";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy Policy | PUNCH" }, { name: "description", content: "How PUNCH handles attendance, location and salary data." }] }),
  component: PrivacyPage,
});
