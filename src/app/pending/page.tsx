import { PendingStatus } from "@/components/PendingStatus";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function PendingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data } = await supabase.rpc("get_my_approval_status");
  const profile = Array.isArray(data) ? data[0] : data;

  if (profile?.approval_status === "approved") {
    redirect("/dashboard");
  }

  return (
    <main className="flex flex-1 items-center px-4 py-10">
      <PendingStatus
        displayName={profile?.display_name ?? ""}
        status={(profile?.approval_status as "pending" | "rejected") ?? "pending"}
      />
    </main>
  );
}
