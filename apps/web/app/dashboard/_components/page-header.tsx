import { isSample } from "@/lib/dashboard/api";

/** Page title, one-line description and actions. Shows the example-data note while the API is not connected. */
export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-1.5">
        <h1 className="text-[32px] leading-tight font-medium tracking-[-0.05em] text-ink-strong">{title}</h1>
        {description ? <p className="max-w-[640px] text-ink-muted">{description}</p> : null}
        {isSample ? <p className="text-xs text-ink-subtle">Example data. The dashboard isn&apos;t connected to your workspace yet.</p> : null}
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}
