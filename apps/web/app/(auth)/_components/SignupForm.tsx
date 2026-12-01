"use client";

import { useState } from "react";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { PasswordInput } from "./PasswordInput";

const MIN_PASSWORD = 12;

/** The server endpoint that creates a workspace and its owner. Not built on the server yet (see the reply on 404 below). */
const SIGNUP_ENDPOINT = "/api/auth/signup";

export function SignupForm({ next }: { next: string }) {
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [state, setState] = useState<{ kind: "idle" | "sending" } | { kind: "error"; message: string }>({ kind: "idle" });

  const checks = [
    { ok: password.length >= MIN_PASSWORD, label: `At least ${MIN_PASSWORD} characters` },
    { ok: /[A-Za-z]/.test(password) && /[0-9\W_]/.test(password), label: "Letters and a number or symbol" },
  ];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (!checks.every((c) => c.ok)) return setState({ kind: "error", message: "Choose a stronger password." });
    if (!agreed) return setState({ kind: "error", message: "Please accept the Terms of Service and Privacy Policy." });
    setState({ kind: "sending" });
    try {
      const res = await fetch(SIGNUP_ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ name: form.get("name"), email: form.get("email"), workspace: form.get("workspace"), password }),
      });
      if (res.ok) {
        window.location.assign(next);
        return;
      }
      if (res.status === 404) return setState({ kind: "error", message: "Sign-up isn't open yet. Ask your workspace owner for an account, or try again soon." });
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setState({ kind: "error", message: body?.error ?? "Something went wrong. Please try again." });
    } catch {
      setState({ kind: "error", message: "Couldn't reach JackOfAds. Check your connection and try again." });
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5" noValidate={false}>
      {state.kind === "error" ? (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="name" className="text-[15px] font-medium text-ink">
            Your name
          </Label>
          <Input id="name" name="name" autoComplete="name" required maxLength={100} placeholder="Alex Morgan" className="h-12 rounded-xl text-base" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="workspace" className="text-[15px] font-medium text-ink">
            Company
          </Label>
          <Input id="workspace" name="workspace" autoComplete="organization" required maxLength={100} placeholder="Acme Inc." className="h-12 rounded-xl text-base" />
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="email" className="text-[15px] font-medium text-ink">
          Work email
        </Label>
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="you@company.com" className="h-12 rounded-xl text-base" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password" className="text-[15px] font-medium text-ink">
          Password
        </Label>
        <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={MIN_PASSWORD} placeholder="Create a password" value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="password-rules" />
        <ul id="password-rules" className="grid gap-1 text-[13px]">
          {checks.map((c) => (
            <li key={c.label} className={cn("flex items-center gap-1.5", c.ok ? "text-success" : "text-ink-muted")}>
              <Check className={cn("size-3.5", c.ok ? "opacity-100" : "opacity-30")} />
              {c.label}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-start gap-2.5">
        <Checkbox id="terms" checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} className="mt-0.5" />
        <Label htmlFor="terms" className="block leading-snug font-normal text-ink-muted">
          I agree to the{" "}
          <a href="/terms" className="font-medium text-brand hover:text-ink">
            Terms of Service
          </a>{" "}
          and{" "}
          <a href="/privacy" className="font-medium text-brand hover:text-ink">
            Privacy Policy
          </a>
          .
        </Label>
      </div>
      <Button type="submit" disabled={state.kind === "sending"} className="h-[52px] w-full rounded-xl text-base">
        {state.kind === "sending" ? <Loader2 className="animate-spin" /> : null}
        Create account
      </Button>
    </form>
  );
}
