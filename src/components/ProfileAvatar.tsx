import { useEffect, useState } from "react";
import { backend } from "@/integrations/firebase/client";
import { initials } from "@/lib/domain";

const sizes = { sm: "size-10 text-sm", md: "size-11", lg: "size-20 text-2xl" };

export function ProfileAvatar({ name, path, size = "md" }: { name: string; path: string | null; size?: keyof typeof sizes }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setUrl(null);
    if (!path) return () => { active = false; };
    void backend.storage.from("avatars").createSignedUrl(path, 3600).then(({ data, error }) => {
      if (active && !error) setUrl(data.signedUrl);
    });
    return () => { active = false; };
  }, [path]);

  return url
    ? <img src={url} alt={`${name} profile`} className={`${sizes[size]} shrink-0 rounded-full object-cover`} />
    : <div aria-label={`${name} profile`} className={`${sizes[size]} flex shrink-0 items-center justify-center rounded-full bg-primary-container font-extrabold text-on-primary-container`}>{initials(name)}</div>;
}
