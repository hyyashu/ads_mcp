import type { Metadata } from "next";
import Link from "next/link";
import { Band, Code, Cta, LogoDisc, PageHero } from "@/components/site/chrome";
import { ClientGrid, PromptList } from "@/components/site/blocks";
import { MCP_URL, PLATFORMS } from "@/lib/site/data";

export const metadata: Metadata = {
  title: "Quickstart · JackOfAds",
  description: "Get started with JackOfAds in four steps: create an account, connect Google Ads or Meta, add JackOfAds to your AI app and ask your first question.",
  alternates: { canonical: "/docs/quickstart" },
};

const STEPS = [
  {
    title: "Create your account",
    text: (
      <>
        <Link href="/signup" className="font-medium text-brand hover:text-ink">Sign up</Link> or{" "}
        <Link href="/login" className="font-medium text-brand hover:text-ink">log in</Link>. The first person in a workspace is its owner.
      </>
    ),
  },
  {
    title: "Connect your accounts",
    text: (
      <>
        In the dashboard, open <strong className="font-medium text-ink">Connections</strong> and connect each platform you use. You sign in with the
        platform itself (Google, Meta or Microsoft); JackOfAds never sees your password. Choose read only if you only want reports.
      </>
    ),
  },
  {
    title: "Add JackOfAds to your AI app",
    text: (
      <>
        Add this address as a remote MCP server or custom connector, then sign in and choose Allow. Step-by-step guides for each app are below.
      </>
    ),
    code: MCP_URL,
  },
  {
    title: "Ask, then approve",
    text: (
      <>
        Ask in your own words. Reports come back straight away. When your AI proposes a change, it appears in{" "}
        <strong className="font-medium text-ink">Approvals</strong> with the exact before and after; nothing runs until you approve it.
      </>
    ),
  },
];

export default function QuickstartPage() {
  return (
    <>
      <PageHero eyebrow="Quickstart" title="From sign-up to first answer in five minutes" intro="Four steps. You need an AI app that supports MCP connectors and access to at least one ad or search account." />
      <Band>
        <ol className="grid gap-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="grid gap-3 rounded-xl border bg-surface p-6 sm:grid-cols-[40px_minmax(0,1fr)]">
              <span className="grid size-10 place-items-center rounded-full bg-brand-tint text-lg font-medium text-brand-ink">{i + 1}</span>
              <div className="grid min-w-0 gap-2">
                <h2 className="text-xl font-medium tracking-[-0.6px] text-ink-strong">{s.title}</h2>
                <p className="text-ink-muted">{s.text}</p>
                {s.code ? <Code>{s.code}</Code> : null}
              </div>
            </li>
          ))}
        </ol>
      </Band>
      <Band tone="wash" title="Setup guide for your AI app">
        <ClientGrid />
      </Band>
      <Band title="Platforms you can connect">
        <div className="flex flex-wrap gap-3">
          {PLATFORMS.map((p) => (
            <Link key={p.key} href={`/${p.slug}`} className="flex items-center gap-3 rounded-xl border bg-surface py-2 pr-4 pl-2 font-medium text-ink hover:text-brand">
              <LogoDisc name={p.logo} size={36} /> {p.name}
            </Link>
          ))}
        </div>
      </Band>
      <Band tone="wash" title="Good first questions">
        <PromptList
          prompts={[
            "List my connected accounts and what each one spent last week.",
            "Which campaigns spent the most last month, and what did they convert?",
            "Which search terms wasted money in the last 30 days?",
            "Which pages lost the most Google clicks this month compared with last month?",
          ]}
        />
      </Band>
      <Cta />
    </>
  );
}
