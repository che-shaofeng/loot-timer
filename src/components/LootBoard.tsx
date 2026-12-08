"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { LootPointCard } from "@/components/LootPointCard";
import { useNow } from "@/hooks/useNow";
import { createClient } from "@/lib/supabase/client";
import { durationPresets, formatDuration } from "@/lib/utils";
import type { LootPoint, Profile, Team, TeamMember } from "@/lib/types";

type LootRow = LootPoint & {
  looter: Profile | null;
};

export function LootBoard({
  team,
  initialPoints,
  members,
  userId,
  inviteUrl,
}: {
  team: Team;
  initialPoints: LootRow[];
  members: (TeamMember & { profile: Profile | null })[];
  userId: string;
  inviteUrl: string;
}) {
  const now = useNow();
  const [points, setPoints] = useState(initialPoints);
  const [name, setName] = useState("");
  const [durationSeconds, setDurationSeconds] = useState(60 * 60);
  const [customMinutes, setCustomMinutes] = useState("");
  const [editing, setEditing] = useState<LootPoint | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const profileMap = useMemo(() => {
    const map = new Map<string, Profile>();
    members.forEach((m) => {
      if (m.profile) map.set(m.user_id, m.profile);
    });
    return map;
  }, [members]);

  const profileMapRef = useRef(profileMap);
  profileMapRef.current = profileMap;

  useEffect(() => {
    setPoints(initialPoints);
  }, [initialPoints]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`loot-points-${team.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "loot_points",
          filter: `team_id=eq.${team.id}`,
        },
        (payload) => {
          const map = profileMapRef.current;
          if (payload.eventType === "INSERT") {
            const row = payload.new as LootPoint;
            setPoints((prev) => {
              if (prev.some((p) => p.id === row.id)) return prev;
              return [
                ...prev,
                {
                  ...row,
                  looter: row.looted_by ? map.get(row.looted_by) ?? null : null,
                },
              ];
            });
          }
          if (payload.eventType === "UPDATE") {
            const row = payload.new as LootPoint;
            setPoints((prev) =>
              prev.map((p) =>
                p.id === row.id
                  ? {
                      ...p,
                      ...row,
                      looter: row.looted_by ? map.get(row.looted_by) ?? p.looter ?? null : null,
                    }
                  : p,
              ),
            );
          }
          if (payload.eventType === "DELETE") {
            const row = payload.old as { id: string };
            setPoints((prev) => prev.filter((p) => p.id !== row.id));
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [team.id]);

  async function copyInvite() {
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  function resetForm() {
    setName("");
    setCustomMinutes("");
    setDurationSeconds(60 * 60);
    setEditing(null);
  }

  async function savePoint(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const minutes = Number(customMinutes);
    const duration =
      customMinutes.trim() && !Number.isNaN(minutes) && minutes > 0
        ? Math.round(minutes * 60)
        : durationSeconds;
    const trimmedName = name.trim();

    if (editing) {
      const { data, error: updateError } = await supabase
        .from("loot_points")
        .update({ name: trimmedName, duration_seconds: duration })
        .eq("id", editing.id)
        .select("*")
        .single();

      if (updateError) {
        setError(updateError.message);
        setBusy(false);
        return;
      }

      setPoints((prev) =>
        prev.map((p) =>
          p.id === data.id
            ? {
                ...p,
                ...data,
                looter: data.looted_by ? profileMap.get(data.looted_by) ?? p.looter : null,
              }
            : p,
        ),
      );
    } else {
      const { data, error: insertError } = await supabase
        .from("loot_points")
        .insert({
          team_id: team.id,
          name: trimmedName,
          duration_seconds: duration,
        })
        .select("*")
        .single();

      if (insertError) {
        setError(insertError.message);
        setBusy(false);
        return;
      }

      setPoints((prev) => {
        if (prev.some((p) => p.id === data.id)) return prev;
        return [...prev, { ...data, looter: null }];
      });
    }

    resetForm();
    setBusy(false);
  }

  function startEdit(point: LootPoint) {
    setEditing(point);
    setName(point.name);
    setDurationSeconds(point.duration_seconds);
    setCustomMinutes(String(Math.round(point.duration_seconds / 60)));
  }

  async function loot(id: string) {
    if (!window.confirm("确认已摸该物资点并开始冷却？")) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const lootedAt = new Date().toISOString();
    const { data, error: updateError } = await supabase
      .from("loot_points")
      .update({
        looted_at: lootedAt,
        looted_by: userId,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      setError(updateError.message);
      setBusy(false);
      return;
    }

    setPoints((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              ...data,
              looter: profileMap.get(userId) ?? p.looter ?? null,
            }
          : p,
      ),
    );
    setBusy(false);
  }

  async function removePoint(id: string) {
    if (!window.confirm("确定删除这个物资点？")) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: deleteError } = await supabase.from("loot_points").delete().eq("id", id);
    if (deleteError) {
      setError(deleteError.message);
      setBusy(false);
      return;
    }
    setPoints((prev) => prev.filter((p) => p.id !== id));
    setBusy(false);
  }

  return (
    <div className="space-y-6">
      <section className="panel space-y-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-wide">{team.name}</h1>
            <p className="mt-1 font-mono text-sm tracking-widest text-muted">
              邀请码 {team.invite_code}
            </p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={copyInvite}>
            {copied ? "已复制链接" : "复制邀请链接"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {members.map((member) => (
            <span
              key={member.id}
              className="rounded-full border border-line bg-elevated px-3 py-1 text-xs text-muted"
            >
              {member.profile?.display_name ?? "未知"}
              {member.role === "owner" ? " · 队长" : ""}
            </span>
          ))}
        </div>
      </section>

      <form onSubmit={savePoint} className="panel space-y-3 p-5">
        <h2 className="text-lg font-semibold text-accent-soft">
          {editing ? "编辑物资点" : "添加物资点"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="lootName">
              名称
            </label>
            <input
              id="lootName"
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={40}
              placeholder="例如：北桥高级物资"
            />
          </div>
          <div>
            <label className="label" htmlFor="customMinutes">
              自定义分钟（可覆盖下方预设）
            </label>
            <input
              id="customMinutes"
              type="number"
              min={1}
              className="field"
              value={customMinutes}
              onChange={(e) => setCustomMinutes(e.target.value)}
              placeholder="例如：90"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {durationPresets().map((preset) => (
            <button
              key={preset.seconds}
              type="button"
              className={`btn py-1.5 text-sm ${
                durationSeconds === preset.seconds && !customMinutes
                  ? "btn-primary"
                  : "btn-ghost"
              }`}
              onClick={() => {
                setDurationSeconds(preset.seconds);
                setCustomMinutes("");
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">
          当前时长：
          {customMinutes.trim()
            ? formatDuration(Math.round(Number(customMinutes) * 60) || durationSeconds)
            : formatDuration(durationSeconds)}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn btn-primary" disabled={busy || !name.trim()}>
            {editing ? "保存修改" : "添加"}
          </button>
          {editing ? (
            <button type="button" className="btn btn-ghost" onClick={resetForm}>
              取消
            </button>
          ) : null}
        </div>
      </form>

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">物资点</h2>
        {points.length === 0 ? (
          <p className="panel p-5 text-sm text-muted">还没有物资点，先添加一个。</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {points.map((point) => (
              <LootPointCard
                key={point.id}
                point={point}
                now={now}
                onLoot={loot}
                onEdit={startEdit}
                onDelete={removePoint}
                busy={busy}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
