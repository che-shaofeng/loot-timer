"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function PendingStatus({
  displayName,
  status,
}: {
  displayName: string;
  status: "pending" | "rejected";
}) {
  const router = useRouter();
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function refresh() {
    setChecking(true);
    setError(null);
    const supabase = createClient();

    const { data, error: rpcError } = await supabase.rpc("get_my_approval_status");
    if (rpcError) {
      setError(`检查失败：${rpcError.message}（请先在 Supabase 执行 003_approval_rpc.sql）`);
      setChecking(false);
      return;
    }

    const profile = Array.isArray(data) ? data[0] : data;
    if (!profile) {
      setError("找不到用户资料");
      setChecking(false);
      return;
    }

    if (profile.approval_status === "approved") {
      window.location.href = "/dashboard";
      return;
    }

    setError(`当前状态仍是「${profile.approval_status}」（${profile.display_name}）`);
    setChecking(false);
    router.refresh();
  }

  return (
    <div className="panel mx-auto w-full max-w-md space-y-4 p-6 sm:p-8">
      <h1 className="text-2xl font-semibold text-accent-soft">
        {status === "rejected" ? "注册未通过" : "等待创作者审核"}
      </h1>
      <p className="text-sm text-muted">
        {status === "rejected"
          ? `${displayName || "你的账号"} 未被通过，暂时无法使用。如有疑问请联系创作者。`
          : `${displayName || "你的账号"} 已注册成功，需要创作者审核通过后才能登录使用。审核通过后点下方刷新即可进入。`}
      </p>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        {status === "pending" ? (
          <button type="button" className="btn btn-primary" onClick={refresh} disabled={checking}>
            {checking ? "检查中…" : "我已被通过，刷新"}
          </button>
        ) : null}
        <button type="button" className="btn btn-ghost" onClick={signOut}>
          退出登录
        </button>
      </div>
    </div>
  );
}
