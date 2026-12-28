import { initializeApp } from "firebase/app";
import { EmailAuthProvider, sendEmailVerification, createUserWithEmailAndPassword, getAuth, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updatePassword, deleteUser, reauthenticateWithCredential, verifyBeforeUpdateEmail, type User } from "firebase/auth";
import { deleteDoc, doc, getDoc, getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, setDoc } from "firebase/firestore";

const app = initializeApp({
  apiKey: import.meta.env["VITE_FIREBASE_API_KEY"],
  authDomain: import.meta.env["VITE_FIREBASE_AUTH_DOMAIN"],
  projectId: import.meta.env["VITE_FIREBASE_PROJECT_ID"],
  appId: import.meta.env["VITE_FIREBASE_APP_ID"],
});
export const auth = getAuth(app);
// Offline support: Firestore keeps a copy of your data on the device and syncs queued writes when the internet returns.
function createDb() {
  try { return initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); } catch { return getFirestore(app); }
}
export const db = createDb();

const ready = new Promise<void>((resolve) => { const off = onAuthStateChanged(auth, () => { off(); resolve(); }); });
export async function currentUser(): Promise<User | null> { await ready; return auth.currentUser; }

const FRIENDLY: Record<string, string> = {
  "auth/invalid-credential": "Wrong email or password",
  "auth/invalid-email": "Enter a valid email address",
  "auth/email-already-in-use": "This email is already registered",
  "auth/weak-password": "Password must be at least 6 characters",
  "auth/requires-recent-login": "Please sign in again, then retry",
  "auth/email-change-needs-verification": "Verify the new email first",
  "auth/operation-not-allowed": "This change is not enabled for the project",
  "auth/too-many-requests": "Too many attempts. Try again later",
  "auth/network-request-failed": "Network error. Check your connection",
};
const msg = (e: unknown) => FRIENDLY[(e as { code?: string }).code ?? ""] ?? (e instanceof Error ? e.message : "Something went wrong");

async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 256 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.85);
}
const fileId = (bucket: string, path: string) => `${bucket}__${path.replace(/\//g, "__")}`;

// Small adapter so the UI keeps its original call shapes while the data lives in Firebase.
export const backend = {
  auth: {
    async getUser() { return { data: { user: await currentUser() }, error: null }; },
    async signInWithPassword(v: { email: string; password: string }) {
      try { await signInWithEmailAndPassword(auth, v.email, v.password); return { error: null }; } catch (e) { return { error: { message: msg(e) } }; }
    },
    async signUp(v: { email: string; password: string; options?: { data?: { full_name?: string; phone?: string }; emailRedirectTo?: string } }) {
      try {
        const c = await createUserWithEmailAndPassword(auth, v.email, v.password);
        void sendEmailVerification(c.user).catch(() => undefined);
        const d = v.options?.data ?? {}, t = new Date().toISOString();
        await setDoc(doc(db, "profiles", c.user.uid), { id: c.user.uid, email: v.email, full_name: d.full_name ?? "", phone: d.phone || null, avatar_url: null, created_at: t, updated_at: t });
        return { data: { session: {}, user: c.user }, error: null };
      } catch (e) { return { data: { session: null, user: null }, error: { message: msg(e) } }; }
    },
    async signOut() { await signOut(auth); },
    async resetPasswordForEmail(email: string, _opts?: unknown) {
      try { await sendPasswordResetEmail(auth, email); return { error: null }; } catch (e) { return { error: { message: msg(e) } }; }
    },
    async verifyPassword(password: string) {
      try { const u = auth.currentUser!; await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email!, password)); return { error: null }; }
      catch { return { error: { message: "Wrong password" } }; }
    },
    async deleteLogin() {
      try { await deleteUser(auth.currentUser!); return { error: null }; } catch (e) { return { error: { message: msg(e) } }; }
    },
    async emailStatus() {
      const u = await currentUser();
      if (u) await u.reload().catch(() => undefined);
      return { verified: !!auth.currentUser?.emailVerified, email: auth.currentUser?.email ?? "" };
    },
    async sendVerification() {
      try { await sendEmailVerification(auth.currentUser!); return { error: null }; } catch (e) { return { error: { message: msg(e) } }; }
    },
    async changeEmail(currentPassword: string, newEmail: string) {
      try {
        const u = auth.currentUser!;
        await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email!, currentPassword));
        await verifyBeforeUpdateEmail(u, newEmail);
        return { error: null };
      } catch (e) { return { error: { message: msg(e) } }; }
    },
    async changePassword(currentPassword: string, newPassword: string) {
      try {
        const u = auth.currentUser!;
        await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email!, currentPassword));
        await updatePassword(u, newPassword);
        return { error: null };
      } catch (e) { return { error: { message: msg(e) } }; }
    },
    async updateUser(v: { password: string }) {
      try { await updatePassword(auth.currentUser!, v.password); return { error: null }; } catch (e) { return { error: { message: msg(e) } }; }
    },
    onAuthStateChange(cb: (event: "SIGNED_IN" | "SIGNED_OUT") => void) {
      let first = true, last: string | null = null;
      const off = onAuthStateChanged(auth, (u) => { const id = u?.uid ?? null; if (!first && id !== last) cb(id ? "SIGNED_IN" : "SIGNED_OUT"); first = false; last = id; });
      return { data: { subscription: { unsubscribe: off } } };
    },
  },
  async rpc(name: string, args: { _code: string }) {
    if (name !== "lookup_workplace") return { data: null, error: { message: "Unknown function" } };
    const code = args._code.trim();
    for (const key of [code, code.toUpperCase()]) {
      const s = await getDoc(doc(db, "workplace_lookup", key));
      if (s.exists()) return { data: s.data(), error: null };
    }
    return { data: null, error: null };
  },
  storage: {
    from(bucket: string) {
      return {
        async upload(path: string, file: File, _opts?: unknown) {
          try {
            await setDoc(doc(db, "files", fileId(bucket, path)), { bucket, path, folder: path.split("/")[0], data_url: await shrink(file), updated_at: new Date().toISOString() });
            return { error: null };
          } catch (e) { return { error: { message: msg(e) } }; }
        },
        async remove(paths: string[]) { await Promise.all(paths.map((p) => deleteDoc(doc(db, "files", fileId(bucket, p))).catch(() => undefined))); return { error: null }; },
        async createSignedUrl(path: string, _seconds?: number) {
          const s = await getDoc(doc(db, "files", fileId(bucket, path)));
          return s.exists() ? { data: { signedUrl: s.data()["data_url"] as string }, error: null } : { data: null, error: { message: "File not found" } };
        },
      };
    },
  },
};
