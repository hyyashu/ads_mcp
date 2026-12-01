import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthTabs, GoogleButton, OrDivider } from "../_components/AuthTabs";
import { PasswordInput } from "../_components/PasswordInput";
import { safeNext } from "../_components/safe-next";

export const metadata: Metadata = { title: "Sign in · JackOfAds" };

/**
 * Sign in. The form is a plain POST to /login, which the JackOfAds server handles (rate limits, password check, session
 * cookie). On failure the server redirects back here with ?error=…; on success it redirects to `next`.
 */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string; reset?: string }> }) {
  const { error, next: rawNext, reset } = await searchParams;
  const next = safeNext(rawNext);

  return (
    <div className="grid gap-6">
      <AuthTabs active="login" next={next} />
      <GoogleButton label="Continue with Google" />
      <OrDivider text="or sign in with email" />

      {error ? (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error.slice(0, 200)}
        </p>
      ) : null}
      {reset ? (
        <p role="status" className="rounded-xl border border-success/30 bg-success-tint px-4 py-3 text-sm text-success">
          If that email has an account, a reset link is on its way.
        </p>
      ) : null}

      <form method="post" action="/login" className="grid gap-5">
        <input type="hidden" name="next" value={next} />
        <div className="grid gap-2">
          <Label htmlFor="email" className="text-[15px] font-medium text-ink">
            Email
          </Label>
          <Input id="email" name="email" type="email" autoComplete="username" required placeholder="you@company.com" className="h-12 rounded-xl text-base" />
        </div>
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-[15px] font-medium text-ink">
              Password
            </Label>
            <Link href="/forgot-password" className="text-sm font-medium text-brand hover:text-ink">
              Forgot password?
            </Link>
          </div>
          <PasswordInput id="password" name="password" autoComplete="current-password" required placeholder="Enter your password" />
        </div>
        <div className="flex items-center gap-2.5">
          <Checkbox id="remember" name="remember" value="1" defaultChecked />
          <Label htmlFor="remember" className="font-normal text-ink">
            Remember me
          </Label>
        </div>
        <Button type="submit" className="h-[52px] w-full rounded-xl text-base">
          Sign in
        </Button>
      </form>

      <p className="text-center text-sm text-ink-muted">
        New to JackOfAds?{" "}
        <Link href={next !== "/dashboard" ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="font-medium text-brand hover:text-ink">
          Create an account
        </Link>
      </p>
    </div>
  );
}
