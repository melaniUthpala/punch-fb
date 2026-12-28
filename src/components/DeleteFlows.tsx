import { useState, type ReactNode } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@/lib/serverFn";
import { toast } from "sonner";
import { backend } from "@/integrations/firebase/client";
import { deleteAccountData, deleteBusinessForever } from "@/lib/punch.functions";
import { ownerDataQueryOptions } from "@/lib/queries";
import { Button, Card, Field, Input, Modal } from "@/components/ui";

type Confirm = { title: string; body: ReactNode; word: string; button: string; run: () => Promise<void> };

function ConfirmModal({ confirm, onClose }: { confirm: Confirm; onClose: () => void }) {
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const ready = typed.trim().toLowerCase() === confirm.word.toLowerCase() && password.length > 0;
  async function go() {
    setBusy(true);
    try {
      const check = await backend.auth.verifyPassword(password);
      if (check.error) throw new Error(check.error.message);
      await confirm.run();
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Deletion did not finish. Please try again."); setBusy(false); }
  }
  return <Modal title={confirm.title} onClose={onClose}><div className="space-y-4">
    <div className="space-y-2 text-sm">{confirm.body}</div>
    <Field label={`Type "${confirm.word}" to confirm`}><Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" /></Field>
    <Field label="Your password"><Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
    <div className="flex gap-2"><Button type="button" variant="danger" loading={busy} disabled={!ready} onClick={() => void go()}>{confirm.button}</Button><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button></div>
  </div></Modal>;
}

function useFinish() {
  const queryClient = useQueryClient(), navigate = useNavigate();
  return async (message: string, to: "/" | "/workspace") => { queryClient.clear(); toast.success(message); await navigate({ to, replace: true }); };
}

// Owner: Settings > Danger zone
export function DangerZoneCard() {
  const { data } = useSuspenseQuery(ownerDataQueryOptions);
  const deleteBusinessFn = useServerFn(deleteBusinessForever), deleteAccountFn = useServerFn(deleteAccountData), finish = useFinish();
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const list = <ul className="list-disc space-y-1 pl-5"><li>All staff records, attendance, leave, salary slips and the change history</li><li>Invites and the join code</li></ul>;
  return <Card className="flex flex-col gap-3 border border-danger-border">
    <div><h2 className="headline text-xl text-danger">Danger zone</h2><p className="text-sm text-muted-foreground">These actions cannot be undone. Download a backup from this page first.</p></div>
    <div className="grid gap-3 sm:grid-cols-2">
      <Button type="button" variant="danger" onClick={() => setConfirm({ title: "Delete business?", word: data.business.name, button: "Delete business forever",
        body: <><p><strong>{data.business.name}</strong> and everything in it will be permanently deleted:</p>{list}<p>Staff logins are not deleted. They will just be disconnected from this workplace. Your own login stays so you can create a new business.</p></>,
        run: async () => { await deleteBusinessFn(); await finish("Business deleted", "/workspace"); } })}>Delete business</Button>
      <Button type="button" variant="danger" onClick={() => setConfirm({ title: "Delete my account?", word: "DELETE", button: "Delete my account forever",
        body: <><p>Your business <strong>{data.business.name}</strong> and your own login will be permanently deleted:</p>{list}<p>You will not be able to sign in again with this email.</p></>,
        run: async () => { await deleteBusinessFn(); await deleteAccountFn(); const r = await backend.auth.deleteLogin(); if (r.error) throw new Error(r.error.message); await finish("Account deleted", "/"); } })}>Delete my account</Button>
    </div>
    {confirm ? <ConfirmModal confirm={confirm} onClose={() => setConfirm(null)} /> : null}
  </Card>;
}

// Staff: Profile page
export function DeleteAccountCard() {
  const deleteAccountFn = useServerFn(deleteAccountData), finish = useFinish();
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  return <Card className="flex flex-col gap-3 border border-danger-border">
    <div><h2 className="headline text-xl text-danger">Delete my account</h2><p className="text-sm text-muted-foreground">Removes your profile, photo and sign-in. Attendance and salary records that your employer must keep stay with the business.</p></div>
    <Button type="button" variant="danger" onClick={() => setConfirm({ title: "Delete my account?", word: "DELETE", button: "Delete my account forever",
      body: <p>You will be signed out and will not be able to use this login again. You can register again later if you need to.</p>,
      run: async () => { await deleteAccountFn(); const r = await backend.auth.deleteLogin(); if (r.error) throw new Error(r.error.message); await finish("Account deleted", "/"); } })}>Delete my account</Button>
    {confirm ? <ConfirmModal confirm={confirm} onClose={() => setConfirm(null)} /> : null}
  </Card>;
}
