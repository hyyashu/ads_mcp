import type { Metadata } from "next";
import { CheckCircle2, Info } from "lucide-react";
import { publicInfo, serverGet } from "@/lib/server-api";
import { Contact, LegalTitle, Section } from "../legal";

export const metadata: Metadata = { title: "Data Deletion · JackOfAds" };

/**
 * How to delete connected data, and the status page Meta sends people to after a data deletion request (?code=…).
 * Meta's callback itself (POST /data-deletion) is handled by the server.
 */
export default async function DataDeletionPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const [info, { code }] = await Promise.all([publicInfo(), searchParams]);
  const name = info.appName;
  let status: { code: string; completedAt: string | null } | null = null;
  if (code?.trim()) {
    try {
      const r = await serverGet<{ code: string; completedAt: string | null; error?: string }>(`/public/data-deletion-status?code=${encodeURIComponent(code.trim())}`, { withCookie: false });
      if (r.status === 200 && r.data) status = r.data;
    } catch {
      status = null;
    }
  }

  return (
    <>
      <LegalTitle title="Data Deletion" updated="2026-12-01" />
      {status ? (
        <p role="status" className="mb-4 flex items-start gap-2 rounded-xl border border-brand/30 bg-brand-wash px-4 py-3 text-sm text-brand-ink">
          {status.completedAt ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" />}
          {status.completedAt ? (
            <span>
              <strong className="font-medium">Completed.</strong> Confirmation code <code>{status.code}</code> was processed at {status.completedAt}. Encrypted Meta credentials and connected Meta account records were revoked and removed.
            </span>
          ) : (
            <span>
              Confirmation code <code>{status.code}</code> has no remaining Meta data on file: it was completed earlier, or the account was already disconnected.
            </span>
          )}
        </p>
      ) : null}
      <Section title={`How to delete your connected data from ${name}`}>
        <ol>
          <li>
            <strong>Inside {name}:</strong> sign in, open <a href="/dashboard/connections">Connections</a> and choose <strong>Disconnect</strong> on any connected platform. We immediately revoke tokens (for Google and Meta) and delete stored
            encrypted credentials and connected account records.
          </li>
          <li>
            <strong>At Meta (Facebook):</strong> open Facebook Settings → Security and Login → Business Integrations, remove {name}, and choose Remove. Meta notifies our callback at <code>{info.issuer || "this site"}/data-deletion</code>.
          </li>
          <li>
            <strong>At Google:</strong> visit <a href="https://myaccount.google.com/permissions">Google Account Permissions</a> and remove access for {name}.
          </li>
          <li>
            <strong>At Bing Webmaster Tools:</strong> remove the authorized app under Bing Webmaster Tools → Settings → API Access (Bing offers no programmatic revoke).
          </li>
          <li>
            <strong>Full workspace deletion:</strong> to delete workspace users, audit logs or execution history before the 30-day automatic retention window ends, contact us below.
          </li>
        </ol>
        <Contact info={info} />
      </Section>
    </>
  );
}
