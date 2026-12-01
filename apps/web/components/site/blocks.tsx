import Link from "next/link";
import { MessageSquareText } from "lucide-react";
import { Code, LogoDisc } from "@/components/site/chrome";
import type { CatalogTool, Client, Platform } from "@/lib/site/data";
import { CLIENTS, toolsFor } from "@/lib/site/data";

/** Numbered setup steps for one AI app. */
export function SetupSteps({ client }: { client: Client }) {
  return (
    <ol className="grid gap-3">
      {client.steps.map((s, i) => (
        <li key={s.title} className="grid gap-3 rounded-xl border bg-surface p-5 sm:grid-cols-[36px_minmax(0,1fr)]">
          <span className="grid size-9 place-items-center rounded-full bg-brand-tint font-medium text-brand-ink">{i + 1}</span>
          <div className="grid min-w-0 gap-2">
            <p className="font-medium text-ink">{s.title}</p>
            <p className="text-ink-muted">{s.text}</p>
            {s.code ? <Code>{s.code}</Code> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Example prompts, as speech bubbles. */
export function PromptList({ prompts }: { prompts: string[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {prompts.map((p) => (
        <li key={p} className="flex items-start gap-3 rounded-xl border bg-surface p-5 text-ink">
          <MessageSquareText className="mt-0.5 size-5 shrink-0 text-brand" />
          <span>“{p}”</span>
        </li>
      ))}
    </ul>
  );
}

const RISK_LABEL: Record<CatalogTool["risk"], string> = {
  read: "Read",
  write: "Change",
  high_impact: "High impact",
  destructive: "Removes",
};

function ToolRows({ tools }: { tools: CatalogTool[] }) {
  return (
    <ul className="divide-y rounded-xl border bg-surface">
      {tools.map((t) => (
        <li key={t.name} className="grid gap-1 px-4 py-3 sm:grid-cols-[minmax(0,260px)_minmax(0,1fr)_auto] sm:items-baseline sm:gap-4">
          <code className="truncate text-[13px] text-ink">{t.name}</code>
          <span className="text-sm text-ink-muted">{t.description}</span>
          <span className="w-fit rounded bg-surface-muted px-2 py-0.5 text-xs text-ink-muted">{RISK_LABEL[t.risk]}</span>
        </li>
      ))}
    </ul>
  );
}

/** Every tool for a platform, read tools and change tools in two collapsible groups. */
export function ToolCatalog({ platform }: { platform: Platform }) {
  const all = toolsFor(platform.key);
  const reads = all.filter((t) => t.kind === "read");
  const writes = all.filter((t) => t.kind === "write");
  return (
    <div className="grid gap-3">
      {[
        { label: "Read tools", note: "Run straight away, read live data.", tools: reads },
        { label: "Change tools", note: "Each change waits for your approval.", tools: writes },
      ]
        .filter((g) => g.tools.length)
        .map((g) => (
          <details key={g.label} className="group rounded-xl border bg-bg">
            <summary className="flex cursor-pointer items-baseline justify-between gap-3 px-5 py-4">
              <span className="font-medium text-ink">
                {g.label} <span className="text-ink-muted">({g.tools.length})</span>
              </span>
              <span className="text-sm text-ink-muted">{g.note}</span>
            </summary>
            <div className="px-3 pb-3">
              <ToolRows tools={g.tools} />
            </div>
          </details>
        ))}
    </div>
  );
}

/** Links to the setup guide for each AI app; with a platform, to the platform × app pages. */
export function ClientGrid({ platform }: { platform?: Platform }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {CLIENTS.map((c) => (
        <Link
          key={c.key}
          href={platform ? `/${platform.base}-${c.slug}` : `/docs/${c.slug}`}
          className="flex items-center gap-3 rounded-xl border bg-surface p-4 font-medium text-ink hover:border-brand/40 hover:text-brand"
        >
          <LogoDisc name={c.logo} size={40} /> {c.name}
        </Link>
      ))}
    </div>
  );
}
