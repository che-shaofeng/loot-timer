"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

export function AdminApprovalPanel({ pendingUsers }: { pendingUsers: Profile[] }) {
  const router = useRouter();
  const [items, setItems] = useState(pendingUsers);

  useEffect(() => {
    setItems(pendingUsers);
  }, [pendingUsers]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function setStatus(userId: string, approval_status: "approved" | "rejected") {
    setBusyId(userId);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { error: rpcError } = await supabase.rpc("set_user_approval", {
      p_user_id: userId,
      p_status: approval_status,
    });

    if (rpcError) {
      setError(rpcError.message);
      setBusyId(null);
      return;
    }

    setItems((prev) => prev.filter((u) => u.id !== userId));
    setMessage(approval_status === "approved" ? "已通过该用户" : "已拒绝该用户");
    setBusyId(null);
    router.refresh();
  }

  async function reload() {
    setError(null);
    const supabase = createClient();
    const { data, error: listError } = await supabase.rpc("list_pending_users");
    if (listError) {
      setError(listError.message);
      return;
    }
    setItems((data as Profile[]) ?? []);
    setMessage("列表已刷新");
  }

  return (
    <section className="panel space-y-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-accent-soft">用户审核</h2>
          <p className="mt-1 text-sm text-muted">新注册用户需你通过后才能使用本站。</p>
        </div>
        <button type="button" className="btn btn-ghost py-1.5 text-sm" onClick={reload}>
          刷新列表
        </button>
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      {message ? <p className="text-sm text-ok">{message}</p> : null}
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-elevated/40 px-3 py-4 text-sm text-muted">
          当前没有待审核用户。有人新注册后，会显示在这里。
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((user) => (
            <li
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-elevated/50 px-3 py-3"
            >
              <div>
                <div className="font-medium">{user.display_name}</div>
                <div className="text-xs text-muted">
                  注册于 {new Date(user.created_at).toLocaleString("zh-CN")}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-primary py-1.5 text-sm"
                  disabled={busyId === user.id}
                  onClick={() => setStatus(user.id, "approved")}
                >
                  通过
                </button>
                <button
                  type="button"
                  className="btn btn-danger py-1.5 text-sm"
                  disabled={busyId === user.id}
                  onClick={() => setStatus(user.id, "rejected")}
                >
                  拒绝
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
