"use client";

import { useState } from "react";
import { AlertCircle, Eye, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiSend } from "@/lib/dashboard/client";
import { cn } from "@/lib/utils";

/** Allow or deny an AI app's access. The server re-checks the whole request on submit and returns where to send the browser. */
export function ConsentForm({ params, clientName, redirectHost, canChooseAccess }: { params: Record<string, string>; clientName: string; redirectHost: string; canChooseAccess: boolean }) {
  const [access, setAccess] = useState<"write" | "read">(canChooseAccess ? "write" : "read");
  const [busy, setBusy] = useState<"allow" | "deny" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(decision: "allow" | "deny") {
    setBusy(decision);
    setError(null);
    try {
      const { redirect } = await apiSend<{ redirect: string }>("/oauth/authorize", "POST", { params, decision, access });
      window.location.assign(redirect);
    } catch (e) {
      setBusy(null);
      setError(e instanceof Error ? e.message : "Something went wrong. Start again from your AI app.");
    }
  }

  const options = [
    { value: "write" as const, icon: ShieldCheck, title: "Read and propose changes", text: "Every change waits for your approval in the dashboard." },
    { value: "read" as const, icon: Eye, title: "Read only", text: "View accounts, campaigns and reports. No changes." },
  ];

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="text-[32px] leading-tight font-medium tracking-[-0.05em] text-ink-strong">Allow {clientName}?</h1>
        <p className="text-ink-muted">
          <span className="font-medium text-ink">{clientName}</span> wants to connect to your JackOfAds workspace. It will be sent back to <code className="rounded bg-surface-muted px-1 text-[13px] text-ink">{redirectHost}</code>. Only continue if you started this from that app.
        </p>
      </div>

      {error ? (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}

      {canChooseAccess ? (
        <fieldset className="grid gap-3">
          <legend className="mb-2 text-[15px] font-medium text-ink">Access</legend>
          {options.map(({ value, icon: Icon, title, text }) => (
            <label key={value} className={cn("flex cursor-pointer items-start gap-3 rounded-xl border bg-surface p-4 transition-colors", access === value ? "border-brand bg-brand-wash" : "hover:border-border-strong")}>
              <input type="radio" name="access" value={value} checked={access === value} onChange={() => setAccess(value)} className="mt-1 size-4 accent-[var(--brand)]" />
              <Icon className="mt-0.5 size-5 shrink-0 text-brand" />
              <span>
                <span className="block font-medium text-ink">{title}</span>
                <span className="block text-sm text-ink-muted">{text}</span>
              </span>
            </label>
          ))}
        </fieldset>
      ) : (
        <div className="flex items-start gap-3 rounded-xl border bg-surface p-4">
          <Eye className="mt-0.5 size-5 shrink-0 text-brand" />
          <span>
            <span className="block font-medium text-ink">Read your connected ad accounts</span>
            <span className="block text-sm text-ink-muted">View accounts, campaigns and reports.</span>
          </span>
        </div>
      )}

      <p className="text-sm text-ink-muted">It can never approve changes itself. Approvals happen only in your browser, in the JackOfAds dashboard.</p>

      <div className="flex gap-3">
        <Button variant="outline" className="h-12 flex-1 rounded-xl text-base" disabled={busy !== null} onClick={() => decide("deny")}>
          {busy === "deny" ? <Loader2 className="animate-spin" /> : null} Deny
        </Button>
        <Button className="h-12 flex-1 rounded-xl text-base" disabled={busy !== null} onClick={() => decide("allow")}>
          {busy === "allow" ? <Loader2 className="animate-spin" /> : null} Allow
        </Button>
      </div>
    </div>
  );
}
