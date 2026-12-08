"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { generateInviteCode } from "@/lib/utils";
import type { Team } from "@/lib/types";

export function TeamManager({
  teams,
  userId,
}: {
  teams: Team[];
  userId: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function createTeam(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const inviteCode = generateInviteCode();

    const { data: team, error: teamError } = await supabase
      .from("teams")
      .insert({
        name: name.trim(),
        invite_code: inviteCode,
        owner_id: userId,
      })
      .select()
      .single();

    if (teamError) {
      setError(teamError.message);
      setBusy(false);
      return;
    }

    const { error: memberError } = await supabase.from("team_members").insert({
      team_id: team.id,
      user_id: userId,
      role: "owner",
    });

    if (memberError) {
      setError(memberError.message);
      setBusy(false);
      return;
    }

    setName("");
    setBusy(false);
    router.push(`/team/${team.id}`);
    router.refresh();
  }

  async function joinTeam(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error: joinError } = await supabase.rpc("join_team_by_invite", {
      p_code: joinCode.trim(),
    });

    if (joinError) {
      setError(joinError.message);
      setBusy(false);
      return;
    }

    setJoinCode("");
    setBusy(false);
    router.push(`/team/${data}`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2">
        <form onSubmit={createTeam} className="panel space-y-3 p-5">
          <h2 className="text-lg font-semibold text-accent-soft">创建队伍</h2>
          <div>
            <label className="label" htmlFor="teamName">
              队伍名称
            </label>
            <input
              id="teamName"
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={40}
              placeholder="例如：今晚刷图小队"
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy || !name.trim()}>
            创建并进入
          </button>
        </form>

        <form onSubmit={joinTeam} className="panel space-y-3 p-5">
          <h2 className="text-lg font-semibold text-accent-soft">加入队伍</h2>
          <div>
            <label className="label" htmlFor="inviteCode">
              邀请码
            </label>
            <input
              id="inviteCode"
              className="field uppercase tracking-widest"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              required
              maxLength={12}
              placeholder="例如：A3K9MP"
            />
          </div>
          <button type="submit" className="btn btn-ghost" disabled={busy || !joinCode.trim()}>
            加入
          </button>
        </form>
      </section>

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">我的队伍</h2>
        {teams.length === 0 ? (
          <p className="panel p-5 text-sm text-muted">还没有队伍，先创建一个或输入邀请码加入。</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {teams.map((team) => (
              <li key={team.id}>
                <Link
                  href={`/team/${team.id}`}
                  className="panel block p-5 transition hover:border-accent/50 hover:bg-elevated/60"
                >
                  <div className="font-semibold">{team.name}</div>
                  <div className="mt-1 font-mono text-xs tracking-widest text-muted">
                    邀请码 {team.invite_code}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
