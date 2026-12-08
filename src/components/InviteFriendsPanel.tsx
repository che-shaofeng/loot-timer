"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

type FriendRow = {
  id: string;
  friend: Profile;
};

export function InviteFriendsPanel({
  teamId,
  userId,
  memberIds,
}: {
  teamId: string;
  userId: string;
  memberIds: string[];
}) {
  const [friends, setFriends] = useState<FriendRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("friendships")
        .select("*")
        .eq("status", "accepted")
        .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);

      const friendIds = (data ?? [])
        .map((row) => (row.requester_id === userId ? row.addressee_id : row.requester_id))
        .filter((id: string) => !memberIds.includes(id));

      if (friendIds.length === 0) {
        setFriends([]);
        return;
      }

      const { data: profiles } = await supabase.from("profiles").select("*").in("id", friendIds);
      const profileMap = new Map(((profiles as Profile[]) ?? []).map((p) => [p.id, p]));

      const rows: FriendRow[] = (data ?? [])
        .map((row) => {
          const friendId = row.requester_id === userId ? row.addressee_id : row.requester_id;
          const friend = profileMap.get(friendId);
          if (!friend || memberIds.includes(friend.id)) return null;
          return { id: row.id as string, friend };
        })
        .filter((item): item is FriendRow => item !== null);

      setFriends(rows);
    }
    void load();
  }, [userId, memberIds]);

  async function invite(friendId: string) {
    setBusyId(friendId);
    setMessage(null);
    const supabase = createClient();
    const { error } = await supabase.from("team_members").insert({
      team_id: teamId,
      user_id: friendId,
      role: "member",
    });
    if (error) {
      setMessage(error.message);
    } else {
      setMessage("已邀请进队");
      setFriends((prev) => prev.filter((f) => f.friend.id !== friendId));
    }
    setBusyId(null);
  }

  return (
    <section className="panel space-y-3 p-5">
      <h2 className="text-lg font-semibold text-accent-soft">邀请好友入队</h2>
      {friends.length === 0 ? (
        <p className="text-sm text-muted">暂无可邀请的好友（需先在好友页互相通过申请）。</p>
      ) : (
        <ul className="space-y-2">
          {friends.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-line bg-elevated/50 px-3 py-2"
            >
              <span>{item.friend.display_name}</span>
              <button
                type="button"
                className="btn btn-primary py-1.5 text-sm"
                disabled={busyId === item.friend.id}
                onClick={() => invite(item.friend.id)}
              >
                邀请
              </button>
            </li>
          ))}
        </ul>
      )}
      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </section>
  );
}
