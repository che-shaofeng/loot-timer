import { TeamManager } from "@/components/TeamManager";
import { createClient } from "@/lib/supabase/server";
import type { Team } from "@/lib/types";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: memberships } = await supabase
    .from("team_members")
    .select("team_id")
    .eq("user_id", user.id);

  const teamIds = (memberships ?? []).map((m) => m.team_id);
  let teams: Team[] = [];

  if (teamIds.length > 0) {
    const { data } = await supabase
      .from("teams")
      .select("*")
      .in("id", teamIds)
      .order("created_at", { ascending: false });
    teams = (data as Team[]) ?? [];
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-wide">队伍</h1>
        <p className="mt-1 text-sm text-muted">创建或加入小队，共享物资刷新倒计时。</p>
      </div>
      <TeamManager teams={teams} userId={user.id} />
    </div>
  );
}
