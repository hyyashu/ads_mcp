import type { PublicInfo } from "@/lib/server-api";

/** Shared pieces of the legal pages. */
export function LegalTitle({ title, updated }: { title: string; updated: string }) {
  return (
    <div className="mb-8 grid gap-2">
      <h1 className="text-[clamp(32px,5vw,44px)] leading-tight font-medium tracking-[-0.05em] text-ink-strong">{title}</h1>
      <p className="text-sm text-ink-muted">Last updated: {updated}</p>
    </div>
  );
}

export function Section({ n, title, children }: { n?: number; title: string; children: React.ReactNode }) {
  return (
    <section className="mb-4 rounded-xl border bg-card p-6 text-ink-muted [&_a]:font-medium [&_a]:text-brand [&_code]:rounded [&_code]:bg-surface-muted [&_code]:px-1 [&_code]:text-[13px] [&_code]:text-ink [&_li]:mt-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-3 [&_strong]:font-medium [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-5">
      <h2 className="mb-3 text-xl font-medium tracking-[-0.6px] text-ink-strong">
        {n ? `${n}. ` : ""}
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Contact({ info }: { info: PublicInfo }) {
  return info.supportEmail ? (
    <p className="mt-3">
      Contact: <a href={`mailto:${info.supportEmail}`}>{info.supportEmail}</a>
    </p>
  ) : (
    <p className="mt-3">Contact the workspace owner who invited you, or the operator of this server.</p>
  );
}
