import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { serverGet } from "@/lib/server-api";
import { ConsentForm } from "./consent-form";

export const metadata: Metadata = { title: "Allow access · JackOfAds", robots: { index: false } };

interface ConsentInfo {
  client: { name: string };
  redirectHost: string;
  scopes: string[];
  canChooseAccess: boolean;
}

/**
 * OAuth consent for MCP clients (Claude, ChatGPT, Cursor...). The app sends the person here; the server validates the request
 * (GET /api/oauth/authorize) and, when they allow, issues the code (POST /api/oauth/authorize). This page only shows it.
 */
export default async function AuthorizePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string") params[k] = v;
  const qs = new URLSearchParams(params).toString();

  const { status, data } = await serverGet<ConsentInfo & { error?: string; redirect?: string }>(`/oauth/authorize?${qs}`);
  if (status === 401) redirect(`/login?next=${encodeURIComponent(`/authorize?${qs}`)}`);
  if (data?.redirect) redirect(data.redirect);
  if (!data || data.error || !data.client) {
    return (
      <div className="grid gap-4">
        <h1 className="text-[32px] leading-tight font-medium tracking-[-0.05em] text-ink-strong">Can&apos;t continue</h1>
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {data?.error ?? "This sign-in request could not be checked. Start again from your AI app."}
        </p>
      </div>
    );
  }

  return <ConsentForm params={params} clientName={data.client.name} redirectHost={data.redirectHost} canChooseAccess={data.canChooseAccess} />;
}
