import { FriendsPanel } from "@/components/FriendsPanel";
import { createClient } from "@/lib/supabase/server";
import type { Friendship, Profile } from "@/lib/types";

export default async function FriendsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("friendships")
    .select("*")
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
    .order("created_at", { ascending: false });

  const rows = (data ?? []) as Friendship[];
  const profileIds = Array.from(
    new Set(rows.flatMap((row) => [row.requester_id, row.addressee_id])),
  );

  let profiles: Profile[] = [];
  if (profileIds.length > 0) {
    const { data: profileRows } = await supabase
      .from("profiles")
      .select("*")
      .in("id", profileIds);
    profiles = (profileRows as Profile[]) ?? [];
  }

  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const friendships = rows.map((row) => ({
    ...row,
    requester: profileMap.get(row.requester_id) ?? null,
    addressee: profileMap.get(row.addressee_id) ?? null,
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-wide">好友</h1>
        <p className="mt-1 text-sm text-muted">按显示名添加好友，再从队伍页邀请入队。</p>
      </div>
      <FriendsPanel userId={user.id} friendships={friendships} />
    </div>
  );
}
