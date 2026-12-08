"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Friendship, Profile } from "@/lib/types";

type FriendshipRow = Friendship & {
  requester: Profile | null;
  addressee: Profile | null;
};

export function FriendsPanel({
  userId,
  friendships,
}: {
  userId: string;
  friendships: FriendshipRow[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pendingIncoming = useMemo(
    () => friendships.filter((f) => f.status === "pending" && f.addressee_id === userId),
    [friendships, userId],
  );
  const pendingOutgoing = useMemo(
    () => friendships.filter((f) => f.status === "pending" && f.requester_id === userId),
    [friendships, userId],
  );
  const accepted = useMemo(
    () => friendships.filter((f) => f.status === "accepted"),
    [friendships],
  );

  async function sendRequest(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const name = query.trim();

    const { data: profile, error: searchError } = await supabase
      .from("profiles")
      .select("*")
      .eq("display_name", name)
      .maybeSingle();

    if (searchError) {
      setError(searchError.message);
      setBusy(false);
      return;
    }
    if (!profile) {
      setError("未找到该显示名");
      setBusy(false);
      return;
    }
    if (profile.id === userId) {
      setError("不能添加自己");
      setBusy(false);
      return;
    }

    const { error: insertError } = await supabase.from("friendships").insert({
      requester_id: userId,
      addressee_id: profile.id,
      status: "pending",
    });

    if (insertError) {
      setError(insertError.message.includes("duplicate") ? "已发送过申请或已是好友" : insertError.message);
      setBusy(false);
      return;
    }

    setQuery("");
    setBusy(false);
    router.refresh();
  }

  async function respond(id: string, status: "accepted" | "rejected") {
    setBusy(true);
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("friendships")
      .update({ status })
      .eq("id", id);
    if (updateError) setError(updateError.message);
    setBusy(false);
    router.refresh();
  }

  async function removeFriendship(id: string) {
    if (!window.confirm("确定删除该好友关系？")) return;
    setBusy(true);
    const supabase = createClient();
    const { error: deleteError } = await supabase.from("friendships").delete().eq("id", id);
    if (deleteError) setError(deleteError.message);
    setBusy(false);
    router.refresh();
  }

  function otherName(row: FriendshipRow) {
    const other = row.requester_id === userId ? row.addressee : row.requester;
    return other?.display_name ?? "未知";
  }

  return (
    <div className="space-y-6">
      <form onSubmit={sendRequest} className="panel space-y-3 p-5">
        <h2 className="text-lg font-semibold text-accent-soft">添加好友</h2>
        <div>
          <label className="label" htmlFor="friendName">
            对方显示名（精确匹配）
          </label>
          <input
            id="friendName"
            className="field"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            required
            placeholder="输入队友的显示名"
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy || !query.trim()}>
          发送申请
        </button>
      </form>

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <section className="panel space-y-3 p-5">
        <h2 className="text-lg font-semibold">待处理申请</h2>
        {pendingIncoming.length === 0 ? (
          <p className="text-sm text-muted">没有新的好友申请</p>
        ) : (
          <ul className="space-y-2">
            {pendingIncoming.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-elevated/50 px-3 py-2"
              >
                <span>{row.requester?.display_name ?? "未知"}</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn btn-primary py-1.5 text-sm"
                    disabled={busy}
                    onClick={() => respond(row.id, "accepted")}
                  >
                    同意
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost py-1.5 text-sm"
                    disabled={busy}
                    onClick={() => respond(row.id, "rejected")}
                  >
                    拒绝
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {pendingOutgoing.length > 0 ? (
          <div className="pt-2">
            <p className="mb-2 text-sm text-muted">已发出：</p>
            <ul className="space-y-1 text-sm text-muted">
              {pendingOutgoing.map((row) => (
                <li key={row.id}>{otherName(row)} · 等待对方处理</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <section className="panel space-y-3 p-5">
        <h2 className="text-lg font-semibold">好友列表</h2>
        {accepted.length === 0 ? (
          <p className="text-sm text-muted">还没有好友</p>
        ) : (
          <ul className="space-y-2">
            {accepted.map((row) => (
              <li
                key={row.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-elevated/50 px-3 py-2"
              >
                <span>{otherName(row)}</span>
                <button
                  type="button"
                  className="btn btn-danger py-1.5 text-sm"
                  disabled={busy}
                  onClick={() => removeFriendship(row.id)}
                >
                  删除
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
