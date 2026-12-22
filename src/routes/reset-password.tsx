import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/components/AuthPages";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Reset password | PUNCH" },
    { name: "description", content: "Choose a new secure password for your PUNCH account." },
    { property: "og:title", content: "Reset your PUNCH password" },
    { property: "og:description", content: "Securely recover access to your workplace account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ResetPasswordPage,
});
