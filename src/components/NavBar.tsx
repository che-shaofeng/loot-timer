"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const links = [
  { href: "/dashboard", label: "队伍" },
  { href: "/friends", label: "好友" },
  { href: "/settings", label: "设置" },
];

export function NavBar({ displayName }: { displayName?: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-[color-mix(in_srgb,var(--bg-deep)_82%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/dashboard" className="text-lg font-semibold tracking-wide text-accent-soft">
          物资计时
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-2 transition ${
                  active
                    ? "bg-elevated text-accent-soft"
                    : "text-muted hover:bg-elevated/70 hover:text-foreground"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden items-center gap-3 sm:flex">
          {displayName ? (
            <span className="max-w-28 truncate text-sm text-muted">{displayName}</span>
          ) : null}
          <button type="button" className="btn btn-ghost px-3 py-1.5 text-sm" onClick={signOut}>
            退出
          </button>
        </div>
      </div>
    </header>
  );
}
