import { useRef, useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/serverFn";
import { Camera, Mail, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/integrations/firebase/client";
import { updateProfile } from "@/lib/punch.functions";
import { businessTypeConfig } from "@/lib/domain";
import { workspaceQueryOptions } from "@/lib/queries";
import { Badge, Button, Card, Field, Input, PageHeader } from "@/components/ui";
import { AppShell } from "@/components/AppShell";
import { DeleteAccountCard } from "@/components/DeleteFlows";
import { ProfileAvatar } from "@/components/ProfileAvatar";

export function ProfilePage() {
  const { data: workspace } = useSuspenseQuery(workspaceQueryOptions);
  const queryClient = useQueryClient();
  const updateFn = useServerFn(updateProfile);
  const [fullName, setFullName] = useState(workspace.profile.full_name);
  const [phone, setPhone] = useState(workspace.profile.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const type = businessTypeConfig(workspace.business);
  async function submit(event: FormEvent) { event.preventDefault(); setSaving(true); try { await updateFn({ data: { fullName, phone } }); await queryClient.invalidateQueries({ queryKey: ["workspace"] }); toast.success("Profile updated"); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not update profile"); } finally { setSaving(false); } }
  async function uploadPhoto(file: File) {
    if (!file.type.startsWith("image/")) { toast.error("Please choose an image file"); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error("Profile photo must be smaller than 2 MB"); return; }
    setUploading(true);
    const previousPath = workspace.profile.avatar_url;
    const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${workspace.profile.id}/${crypto.randomUUID()}.${extension}`;
    try {
      const { error } = await backend.storage.from("avatars").upload(path, file, { contentType: file.type });
      if (error) throw error;
      await updateFn({ data: { fullName, phone, avatarUrl: path } });
      if (previousPath && previousPath !== path) await backend.storage.from("avatars").remove([previousPath]);
      await queryClient.invalidateQueries({ queryKey: ["workspace"] });
      await queryClient.invalidateQueries({ queryKey: ["owner-data"] });
      toast.success("Profile photo updated");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not upload photo"); }
    finally { setUploading(false); }
  }
  return <AppShell mode={workspace.role === "owner" ? "owner" : "staff"}><div className="page-wrap page-stack animate-enter"><PageHeader title="Profile Settings" subtitle="Your personal account details" />
    <div className="grid items-start gap-5 lg:grid-cols-[.7fr_1.3fr]"><Card className="text-center"><div className="flex justify-center"><ProfileAvatar name={workspace.profile.full_name} path={workspace.profile.avatar_url} size="lg" /></div><h2 className="headline mt-4 text-xl">{workspace.profile.full_name}</h2><p className="mt-1 text-sm capitalize text-muted-foreground">{workspace.role === "owner" ? "Business Owner" : workspace.membership?.job_title ?? type.staffLabel}</p><input ref={fileInput} type="file" accept="image/*" className="hidden" aria-label="Profile photo file" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadPhoto(file); event.target.value = ""; }} /><Button className="mt-5" size="sm" variant="secondary" icon={Camera} loading={uploading} onClick={() => fileInput.current?.click()}>{workspace.profile.avatar_url ? "Change Photo" : "Add Photo"}</Button><p className="mt-2 text-xs text-muted-foreground">JPG or PNG, up to 2 MB</p><div className="mt-4 flex justify-center"><Badge><ShieldCheck className="size-3.5" />Verified account</Badge></div></Card>
      <Card><form onSubmit={submit} className="space-y-4"><Field label="Full Name"><Input required value={fullName} onChange={(e) => setFullName(e.target.value)} /></Field><Field label="Phone Number"><Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="077 123 4567" /></Field><Field label="Email"><div className="relative"><Mail className="absolute left-4 top-3.5 size-4 text-primary" /><Input className="pl-11" value={workspace.profile.email} disabled /></div></Field><Button type="submit" loading={saving} icon={Save}>Save Profile</Button></form></Card></div>
  {workspace.role === "staff" ? <DeleteAccountCard /> : null}</div></AppShell>;
}
