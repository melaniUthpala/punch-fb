import { useRef, useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/serverFn";
import { Camera, KeyRound, Mail, Save } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/integrations/firebase/client";
import { updateProfile } from "@/lib/punch.functions";
import { workspaceQueryOptions } from "@/lib/queries";
import { Button, Card, Field, Input } from "@/components/ui";
import { ProfileAvatar } from "@/components/ProfileAvatar";

// "My Account" section for the owner: photo, name, phone, sign-in email and password.
export function OwnerAccountCard() {
  const { data: workspace } = useSuspenseQuery(workspaceQueryOptions);
  const queryClient = useQueryClient();
  const updateFn = useServerFn(updateProfile);
  const fileInput = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState(workspace.profile.full_name);
  const [phone, setPhone] = useState(workspace.profile.phone ?? "");
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState<"" | "details" | "photo" | "email" | "password">("");
  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: ["workspace"] }); await queryClient.invalidateQueries({ queryKey: ["owner-data"] }); };
  const fail = (cause: unknown, fallback: string) => toast.error(cause instanceof Error ? cause.message : fallback);

  async function saveDetails(event: FormEvent) {
    event.preventDefault(); setBusy("details");
    try { await updateFn({ data: { fullName, phone } }); await refresh(); toast.success("Account details updated"); } catch (cause) { fail(cause, "Could not update details"); } finally { setBusy(""); }
  }
  async function uploadPhoto(file: File) {
    if (!file.type.startsWith("image/")) { toast.error("Please choose an image file"); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Photo must be smaller than 5 MB"); return; }
    setBusy("photo");
    const previous = workspace.profile.avatar_url, ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${workspace.profile.id}/${crypto.randomUUID()}.${ext}`;
    try {
      const { error } = await backend.storage.from("avatars").upload(path, file, { contentType: file.type });
      if (error) throw new Error(error.message);
      await updateFn({ data: { fullName, phone, avatarUrl: path } });
      if (previous && previous !== path) await backend.storage.from("avatars").remove([previous]);
      await refresh(); toast.success("Profile photo updated");
    } catch (cause) { fail(cause, "Could not upload photo"); } finally { setBusy(""); }
  }
  async function changeEmail(event: FormEvent) {
    event.preventDefault(); setBusy("email");
    const { error } = await backend.auth.changeEmail(emailPassword, newEmail.trim());
    setBusy("");
    if (error) { toast.error(error.message); return; }
    setNewEmail(""); setEmailPassword(""); toast.success("Verification link sent to your new email. Open it to finish the change.");
  }
  async function changePassword(event: FormEvent) {
    event.preventDefault(); setBusy("password");
    const { error } = await backend.auth.changePassword(currentPassword, newPassword);
    setBusy("");
    if (error) { toast.error(error.message); return; }
    setCurrentPassword(""); setNewPassword(""); toast.success("Password changed");
  }

  return <Card className="flex flex-col gap-5">
    <h2 className="headline text-xl">My Account</h2>
    <div className="grid items-start gap-5 lg:grid-cols-[auto_1fr]">
      <div className="flex flex-col items-center gap-2 text-center">
        <ProfileAvatar name={workspace.profile.full_name} path={workspace.profile.avatar_url} size="lg" />
        <input ref={fileInput} type="file" accept="image/*" className="hidden" aria-label="Profile photo file" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadPhoto(f); e.target.value = ""; }} />
        <Button type="button" size="sm" variant="secondary" icon={Camera} loading={busy === "photo"} onClick={() => fileInput.current?.click()}>{workspace.profile.avatar_url ? "Change Photo" : "Add Photo"}</Button>
      </div>
      <form onSubmit={saveDetails} className="grid gap-3 sm:grid-cols-2">
        <Field label="Full Name"><Input required minLength={2} value={fullName} onChange={(e) => setFullName(e.target.value)} /></Field>
        <Field label="Phone Number"><Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="077 123 4567" /></Field>
        <Field label="Sign-in email"><Input value={workspace.profile.email} readOnly /></Field>
        <div className="flex items-end"><Button type="submit" icon={Save} loading={busy === "details"}>Save details</Button></div>
      </form>
    </div>
    <div className="grid gap-5 border-t border-glass-border pt-5 lg:grid-cols-2">
      <form onSubmit={changeEmail} className="flex flex-col gap-3">
        <h3 className="flex items-center gap-2 font-bold"><Mail className="size-4 text-primary" />Change email</h3>
        <Field label="New email"><Input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="new@example.com" /></Field>
        <Field label="Current password" hint="We send a verification link to the new email."><Input type="password" required autoComplete="current-password" value={emailPassword} onChange={(e) => setEmailPassword(e.target.value)} /></Field>
        <Button type="submit" variant="secondary" loading={busy === "email"}>Send verification link</Button>
      </form>
      <form onSubmit={changePassword} className="flex flex-col gap-3">
        <h3 className="flex items-center gap-2 font-bold"><KeyRound className="size-4 text-primary" />Change password</h3>
        <Field label="Current password"><Input type="password" required autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></Field>
        <Field label="New password" hint="Use at least 6 characters"><Input type="password" required minLength={6} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></Field>
        <Button type="submit" variant="secondary" loading={busy === "password"}>Change password</Button>
      </form>
    </div>
  </Card>;
}
