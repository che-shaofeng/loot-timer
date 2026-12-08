import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { LootBoard } from "@/components/LootBoard";
import { InviteFriendsPanel } from "@/components/InviteFriendsPanel";
import { TeamActions } from "@/components/TeamActions";
import { createClient } from "@/lib/supabase/server";
import type { LootPoint, Profile, Team, TeamMember } from "@/lib/types";

export default async function TeamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("team_members")
    .select("role")
    .eq("team_id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) notFound();

  const { data: team } = await supabase.from("teams").select("*").eq("id", id).single();
  if (!team) notFound();

  const { data: memberRows } = await supabase
    .from("team_members")
    .select("*, profile:profiles(*)")
    .eq("team_id", id)
    .order("created_at", { ascending: true });

  const { data: pointRows } = await supabase
    .from("loot_points")
    .select("*")
    .eq("team_id", id)
    .order("created_at", { ascending: true });

  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  const inviteUrl = host
    ? `${proto}://${host}/join/${team.invite_code}`
    : `/join/${team.invite_code}`;

  const members = (memberRows ?? []) as (TeamMember & { profile: Profile | null })[];
  const profileById = new Map(
    members.filter((m) => m.profile).map((m) => [m.user_id, m.profile as Profile]),
  );
  const points = ((pointRows ?? []) as LootPoint[]).map((point) => ({
    ...point,
    looter: point.looted_by ? profileById.get(point.looted_by) ?? null : null,
  }));

  return (
    <div className="space-y-6">
      <LootBoard
        team={team as Team}
        initialPoints={points}
        members={members}
        userId={user.id}
        inviteUrl={inviteUrl}
      />
      <InviteFriendsPanel teamId={id} userId={user.id} memberIds={members.map((m) => m.user_id)} />
      <TeamActions
        team={team as Team}
        userId={user.id}
        isOwner={membership.role === "owner"}
      />
    </div>
  );
}
