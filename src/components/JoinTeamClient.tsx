"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function JoinTeamClient({ code }: { code: string }) {
  const router = useRouter();
  const [teamName, setTeamName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace(`/login?next=/join/${encodeURIComponent(code)}`);
        return;
      }

      const { data, error: lookupError } = await supabase.rpc("get_team_by_invite", {
        p_code: code,
      });

      if (lookupError) {
        setError(lookupError.message);
        setLoading(false);
        return;
      }

      const row = Array.isArray(data) ? data[0] : data;
      if (!row) {
        setError("邀请码无效");
        setLoading(false);
        return;
      }

      setTeamName(row.name);
      setLoading(false);
    }

    void load();
  }, [code, router]);

  async function join() {
    setJoining(true);
    setError(null);
    const supabase = createClient();
    const { data, error: joinError } = await supabase.rpc("join_team_by_invite", {
      p_code: code,
    });
    if (joinError) {
      setError(joinError.message);
      setJoining(false);
      return;
    }
    router.push(`/team/${data}`);
    router.refresh();
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <div className="panel space-y-4 p-6">
        <h1 className="text-2xl font-semibold text-accent-soft">加入队伍</h1>
        {loading ? <p className="text-sm text-muted">正在读取邀请…</p> : null}
        {!loading && teamName ? (
          <>
            <p className="text-sm text-muted">
              队伍：<span className="text-foreground">{teamName}</span>
            </p>
            <p className="font-mono tracking-widest text-muted">{code.toUpperCase()}</p>
            <button type="button" className="btn btn-primary w-full" disabled={joining} onClick={join}>
              {joining ? "加入中…" : "确认加入"}
            </button>
          </>
        ) : null}
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <Link href="/dashboard" className="block text-center text-sm text-muted hover:text-accent-soft">
          返回队伍页
        </Link>
      </div>
    </main>
  );
}
