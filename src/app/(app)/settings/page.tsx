import { AdminApprovalPanel } from "@/components/AdminApprovalPanel";
import { SettingsForm } from "@/components/SettingsForm";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: statusData } = await supabase.rpc("get_my_approval_status");
  const me = Array.isArray(statusData) ? statusData[0] : statusData;
  const isAdmin = Boolean(me?.is_admin) && me?.approval_status === "approved";

  let pendingUsers: Profile[] = [];
  if (isAdmin) {
    const { data } = await supabase.rpc("list_pending_users");
    pendingUsers = ((data as Profile[]) ?? []).map((row) => ({
      id: row.id,
      display_name: row.display_name,
      created_at: row.created_at,
      approval_status: "pending",
    }));
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-wide">设置</h1>
        <p className="mt-1 text-sm text-muted">
          {isAdmin
            ? "修改资料，并审核新用户的注册申请。"
            : "修改显示名，方便队友识别。"}
        </p>
      </div>
      <SettingsForm
        userId={user.id}
        initialName={me?.display_name ?? ""}
        email={user.email ?? ""}
      />
      {isAdmin ? <AdminApprovalPanel pendingUsers={pendingUsers} /> : null}
    </div>
  );
}
