"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "register";

function AuthFormInner({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    const supabase = createClient();

    try {
      if (mode === "register") {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName.trim() },
          },
        });
        if (signUpError) throw signUpError;
        setMessage("注册成功，请等待创作者审核通过后再使用。");
        router.push("/pending");
        router.refresh();
      } else {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;

        const userId = signInData.user?.id;
        if (userId) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("approval_status")
            .eq("id", userId)
            .maybeSingle();
          if (profile?.approval_status !== "approved") {
            router.push("/pending");
            router.refresh();
            return;
          }
        }

        router.push(nextPath.startsWith("/") ? nextPath : "/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel mx-auto w-full max-w-md space-y-4 p-6 sm:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-wide text-accent-soft">
          {mode === "login" ? "登录" : "注册"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {mode === "login" ? "进入你的物资刷新小队" : "创建账号后即可组队共享倒计时"}
        </p>
      </div>

      {mode === "register" ? (
        <div>
          <label className="label" htmlFor="displayName">
            显示名
          </label>
          <input
            id="displayName"
            className="field"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            minLength={2}
            maxLength={24}
            placeholder="队友看到的名字"
          />
        </div>
      ) : null}

      <div>
        <label className="label" htmlFor="email">
          邮箱
        </label>
        <input
          id="email"
          type="email"
          className="field"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
      </div>

      <div>
        <label className="label" htmlFor="password">
          密码
        </label>
        <input
          id="password"
          type="password"
          className="field"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
      </div>

      {error ? <p className="text-sm text-danger">{error}</p> : null}
      {message ? <p className="text-sm text-ok">{message}</p> : null}

      <button type="submit" className="btn btn-primary w-full" disabled={loading}>
        {loading ? "请稍候…" : mode === "login" ? "登录" : "注册"}
      </button>

      <p className="text-center text-sm text-muted">
        {mode === "login" ? (
          <>
            还没有账号？{" "}
            <Link href="/register" className="text-accent-soft underline-offset-2 hover:underline">
              去注册
            </Link>
          </>
        ) : (
          <>
            已有账号？{" "}
            <Link href="/login" className="text-accent-soft underline-offset-2 hover:underline">
              去登录
            </Link>
          </>
        )}
      </p>
    </form>
  );
}

export function AuthForm({ mode }: { mode: Mode }) {
  return (
    <Suspense fallback={<div className="panel mx-auto w-full max-w-md p-6 text-muted">加载中…</div>}>
      <AuthFormInner mode={mode} />
    </Suspense>
  );
}
