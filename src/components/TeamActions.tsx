"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Team } from "@/lib/types";

export function TeamActions({
  team,
  userId,
  isOwner,
}: {
  team: Team;
  userId: string;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function leaveTeam() {
    if (!window.confirm(isOwner ? "队长退出前请先解散队伍，或转让后退出。确定仅退出？" : "确定退出该队伍？")) {
      return;
    }
    if (isOwner) {
      setError("队长请使用「解散队伍」。");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const { error: leaveError } = await supabase
      .from("team_members")
      .delete()
      .eq("team_id", team.id)
      .eq("user_id", userId);
    if (leaveError) {
      setError(leaveError.message);
      setBusy(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  async function dissolveTeam() {
    if (!window.confirm("确定解散队伍？物资点将一并删除。")) return;
    setBusy(true);
    const supabase = createClient();
    const { error: deleteError } = await supabase.from("teams").delete().eq("id", team.id);
    if (deleteError) {
      setError(deleteError.message);
      setBusy(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <section className="panel space-y-3 p-5">
      <h2 className="text-lg font-semibold text-accent-soft">队伍操作</h2>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        {!isOwner ? (
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={leaveTeam}>
            退出队伍
          </button>
        ) : (
          <button type="button" className="btn btn-danger" disabled={busy} onClick={dissolveTeam}>
            解散队伍
          </button>
        )}
      </div>
    </section>
  );
}
