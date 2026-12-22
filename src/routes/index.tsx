import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/LandingPage";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "PUNCH | Staff Attendance & Payroll for Every Business" },
    { name: "description", content: "One multi-business app for staff attendance, approvals, leave, GPS/QR punch and private payroll in Sri Lanka." },
    { property: "og:title", content: "PUNCH — Every Workday. One Simple App." },
    { property: "og:description", content: "Attendance, leave and private payroll for shops, salons, hotels, pharmacies, factories and more." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: LandingPage,
});
