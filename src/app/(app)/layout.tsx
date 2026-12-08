import { redirect } from "next/navigation";
import { NavBar } from "@/components/NavBar";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data } = await supabase.rpc("get_my_approval_status");
  const profile = Array.isArray(data) ? data[0] : data;

  if (profile?.approval_status !== "approved") {
    redirect("/pending");
  }

  return (
    <>
      <NavBar displayName={profile?.display_name} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
    </>
  );
}
