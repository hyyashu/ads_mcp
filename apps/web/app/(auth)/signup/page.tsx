import type { Metadata } from "next";
import Link from "next/link";
import { AuthTabs, GoogleButton, OrDivider } from "../_components/AuthTabs";
import { SignupForm } from "../_components/SignupForm";
import { safeNext } from "../_components/safe-next";

export const metadata: Metadata = { title: "Create your account · JackOfAds" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return (
    <div className="grid gap-6">
      <AuthTabs active="signup" next={next} />
      <GoogleButton label="Sign up with Google" />
      <OrDivider text="or sign up with email" />
      <SignupForm next={next} />
      <p className="text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <Link href={next !== "/dashboard" ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-medium text-brand hover:text-ink">
          Sign in
        </Link>
      </p>
    </div>
  );
}
