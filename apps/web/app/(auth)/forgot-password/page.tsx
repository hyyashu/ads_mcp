import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata: Metadata = { title: "Reset your password · JackOfAds" };

/** Request a password reset link. The server endpoint (/forgot-password POST) is not built yet. */
export default function ForgotPasswordPage() {
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="text-[32px] leading-tight font-medium tracking-[-0.05em] text-ink-strong">Reset your password</h1>
        <p className="text-ink-muted">Enter the email you sign in with. We&apos;ll send you a link to choose a new password.</p>
      </div>
      <form method="post" action="/forgot-password" className="grid gap-5">
        <div className="grid gap-2">
          <Label htmlFor="email" className="text-[15px] font-medium text-ink">
            Email
          </Label>
          <Input id="email" name="email" type="email" autoComplete="email" required placeholder="you@company.com" className="h-12 rounded-xl text-base" />
        </div>
        <Button type="submit" className="h-[52px] w-full rounded-xl text-base">
          Send reset link
        </Button>
      </form>
      <Link href="/login" className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-brand hover:text-ink">
        <ArrowLeft className="size-4" /> Back to sign in
      </Link>
    </div>
  );
}
