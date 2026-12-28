import { Link } from "@tanstack/react-router";
import { DatabaseBackup } from "lucide-react";
import type { Business } from "@/lib/domain";

// Free plans have no automatic backups, so remind the owner to download one every 30 days.
export function BackupReminder({ business }: { business: Business }) {
  const last = (business as Business & { last_backup_at?: string | null }).last_backup_at;
  const days = last ? Math.floor((Date.now() - new Date(last).getTime()) / 86400000) : null;
  if (days !== null && days < 30) return null;
  return <Link to="/settings" className="surface-row flex items-center gap-3 border border-warning/40 p-4 text-sm">
    <DatabaseBackup className="size-5 shrink-0 text-warning" />
    <span className="min-w-0 flex-1"><strong>Back up your data.</strong> {days === null ? "You have never downloaded a backup." : `Your last backup was ${days} days ago.`} Tap here to download one (takes a few seconds).</span>
  </Link>;
}
