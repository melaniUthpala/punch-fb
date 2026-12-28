import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { SUPPORT_EMAIL } from "@/lib/config";
import { Card } from "@/components/ui";

const UPDATED = "24 December 2026";
function Shell({ title, children }: { title: string; children: ReactNode }) {
  return <main className="mx-auto max-w-3xl px-5 py-8">
    <Link to="/" className="text-sm font-bold text-primary">← Back to PUNCH</Link>
    <Card className="mt-4 flex flex-col gap-5"><div><h1 className="headline text-3xl">{title}</h1><p className="mt-1 text-xs text-muted-foreground">Last updated: {UPDATED}</p></div>{children}</Card>
  </main>;
}
function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="flex flex-col gap-2"><h2 className="headline text-lg">{title}</h2><div className="flex flex-col gap-2 text-sm leading-relaxed text-foreground/85">{children}</div></section>;
}
const Contact = () => <Section title="Contact">{SUPPORT_EMAIL ? <p>Questions about this page: <a className="font-bold text-primary" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p> : <p>For questions about your data, please contact the owner of your workplace.</p>}</Section>;

export function PrivacyPage() {
  return <Shell title="Privacy Policy">
    <p className="text-sm leading-relaxed">PUNCH is a workplace attendance, leave and payroll app. A business (the "Owner") creates a workspace and invites its staff. This page explains what data PUNCH handles and who can see it.</p>
    <Section title="What we collect">
      <ul className="list-disc space-y-1 pl-5">
        <li>Account details: name, phone number, email address and profile photo. Passwords are handled by Google Firebase Authentication and are never visible to the Owner or to PUNCH.</li>
        <li>Attendance: punch in and punch out times, the punch method (GPS or QR) and your GPS coordinates at the moment you punch.</li>
        <li>Leave requests, and salary details entered by the Owner (daily wage, overtime, bonus, deductions).</li>
      </ul>
    </Section>
    <Section title="Location"><p>Your location is read only when you tap Punch with GPS punching turned on. PUNCH does not track your location in the background.</p></Section>
    <Section title="Who can see your data">
      <ul className="list-disc space-y-1 pl-5">
        <li>The Owner of your workplace can see staff attendance, leave and salary information.</li>
        <li>You can see your own attendance and leave. You can see your salary slip only after the Owner releases it.</li>
        <li>Staff cannot see each other's salary.</li>
        <li>Any correction an Owner makes to a punch is recorded in a permanent change history.</li>
      </ul>
    </Section>
    <Section title="Where data is stored"><p>Data is stored with Google Firebase (Authentication, Cloud Firestore and Hosting). It is sent over encrypted HTTPS connections. We do not sell personal data or use it for advertising.</p></Section>
    <Section title="Keeping and deleting data"><p>Data is kept while the workspace is active. Owners can download a backup of their business data from Settings. To correct or delete your personal data, ask your Owner or contact us using the details below.</p></Section>
    <Section title="Deleting your account"><p>You can delete your account from the app (Profile for staff, Settings for owners). This removes your profile, photo and sign-in. Attendance and salary records that your employer needs to keep stay with the business. An Owner who deletes the business removes all of its data permanently.</p></Section>
    <Contact />
  </Shell>;
}

export function TermsPage() {
  return <Shell title="Terms of Use">
    <p className="text-sm leading-relaxed">By creating an account or using PUNCH you agree to these terms.</p>
    <Section title="The service"><p>PUNCH helps a business record attendance, manage leave and prepare payroll. Features may change over time. We aim to keep the service available but do not promise it will be uninterrupted or error free.</p></Section>
    <Section title="Owners">
      <ul className="list-disc space-y-1 pl-5">
        <li>You are responsible for informing your staff how their attendance, location and salary data is used, and for following the labour and data laws that apply to your business.</li>
        <li>You are responsible for checking wages, overtime, bonuses and deductions before you release salaries. Calculations in the app are a tool, not professional payroll advice.</li>
        <li>Keep your sign-in details secure and download backups regularly from Settings.</li>
      </ul>
    </Section>
    <Section title="Staff"><p>Punch honestly and only for yourself. Do not share your account or try to fake your time or location. The Owner may correct or review punches.</p></Section>
    <Section title="GPS and QR"><p>GPS accuracy depends on your phone, signal and surroundings. A punch may occasionally be rejected or inaccurate. Ask your Owner to correct a missed or wrong punch.</p></Section>
    <Section title="Acceptable use"><p>Do not misuse the service, attempt to access other workspaces, or interfere with its operation.</p></Section>
    <Section title="No warranty and liability"><p>PUNCH is provided "as is". To the extent allowed by law, we are not liable for indirect or consequential losses, or for losses caused by incorrect data entered by users.</p></Section>
    <Section title="Ending use"><p>You may stop using PUNCH at any time. We may suspend accounts that break these terms. Owners can deactivate staff at any time.</p></Section>
    <Section title="Changes"><p>We may update these terms. Continued use after an update means you accept it.</p></Section>
    <Contact />
  </Shell>;
}
