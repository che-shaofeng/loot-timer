"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SettingsForm({
  userId,
  initialName,
  email,
}: {
  userId: string;
  initialName: string;
  email: string;
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialName);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ display_name: displayName.trim() })
      .eq("id", userId);

    if (updateError) {
      setError(
        updateError.message.includes("duplicate") ? "该显示名已被占用" : updateError.message,
      );
      setBusy(false);
      return;
    }

    setMessage("已保存");
    setBusy(false);
    router.refresh();
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="panel space-y-3 p-5">
        <h2 className="text-lg font-semibold text-accent-soft">个人资料</h2>
        <p className="text-sm text-muted">邮箱：{email}</p>
        <div>
          <label className="label" htmlFor="displayName">
            显示名
          </label>
          <input
            id="displayName"
            className="field"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            minLength={2}
            maxLength={24}
          />
        </div>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        {message ? <p className="text-sm text-ok">{message}</p> : null}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          保存
        </button>
      </form>

      <section className="panel space-y-3 p-5 sm:hidden">
        <h2 className="text-lg font-semibold text-accent-soft">账号</h2>
        <button type="button" className="btn btn-ghost" onClick={signOut}>
          退出登录
        </button>
      </section>
    </div>
  );
}
