import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, ListChecks, Rocket, ShieldCheck } from "lucide-react";
import { Band, Code, Cta, LogoDisc, PageHero } from "@/components/site/chrome";
import { ClientGrid } from "@/components/site/blocks";
import { MCP_URL, PLATFORMS } from "@/lib/site/data";

export const metadata: Metadata = {
  title: "Set up JackOfAds in Claude, ChatGPT, Cursor and more",
  description: "Set up JackOfAds in five minutes: create an account, connect Google Ads, Meta or Search Console, add one address to Claude, ChatGPT, Cursor, Claude Code or Codex, and ask.",
  alternates: { canonical: "/setup" },
};

const STEPS = [
  {
    title: "Create your account",
    text: (
      <>
        <Link href="/signup" className="font-medium text-brand hover:text-ink">Sign up</Link> or <Link href="/login" className="font-medium text-brand hover:text-ink">log in</Link>. The first person in a workspace is its owner.
      </>
    ),
  },
  {
    title: "Connect your accounts",
    text: (
      <>
        In the dashboard, open <strong className="font-medium text-ink">Connections</strong> and connect each platform you use. You sign in with the platform itself (Google, Meta or Microsoft); JackOfAds never sees your password. Choose read only
        if you only want reports. <Link href="/docs/concepts/connecting-accounts" className="font-medium text-brand hover:text-ink">More about connecting</Link>
      </>
    ),
  },
  {
    title: "Add JackOfAds to your AI app",
    text: <>Add this address as a remote MCP server or custom connector, then sign in and choose Allow. Pick your app below for the exact steps.</>,
    code: MCP_URL,
  },
  {
    title: "Ask, then approve",
    text: (
      <>
        Ask in your own words. Reports come back straight away. When your AI proposes a change, it appears in <strong className="font-medium text-ink">Approvals</strong> with the exact before and after; nothing runs until you approve
        it. <Link href="/docs/concepts/approvals" className="font-medium text-brand hover:text-ink">How approvals work</Link>
      </>
    ),
  },
];

const DOCS = [
  { href: "/docs/quickstart", icon: Rocket, title: "Quickstart", text: "The same steps in the docs, with first questions to ask." },
  { href: "/docs/concepts/approvals", icon: ShieldCheck, title: "Approvals", text: "How changes are held, checked by Google and approved." },
  { href: "/docs/tools", icon: ListChecks, title: "Tool reference", text: "Every tool by platform, with its parameters." },
  { href: "/docs", icon: BookOpen, title: "All docs", text: "Platform guides, automation rules, roles, errors and FAQ." },
];

export default function SetupPage() {
  return (
    <>
      <PageHero eyebrow="Setup" title="Set up JackOfAds in five minutes" intro="One address works in every AI app that supports remote MCP servers. Four steps, then ask your first question.">
        <div className="grid max-w-[560px] gap-2">
          <p className="text-sm font-medium text-ink">MCP server address</p>
          <Code>{MCP_URL}</Code>
        </div>
      </PageHero>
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
      <Band tone="wash" title="Choose your AI app" intro="Step-by-step setup for each app.">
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
      <Band tone="wash" title="Go deeper in the docs">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {DOCS.map(({ href, icon: Icon, title, text }) => (
            <Link key={href} href={href} className="group rounded-xl border bg-surface p-6 hover:border-brand/40">
              <Icon className="size-6 text-brand" />
              <h3 className="mt-3 mb-2 flex items-center gap-2 text-xl font-medium tracking-[-0.6px] text-ink-strong">
                {title} <ArrowRight className="size-4 opacity-0 transition group-hover:opacity-100" />
              </h3>
              <p className="text-ink-muted">{text}</p>
            </Link>
          ))}
        </div>
      </Band>
      <Cta />
    </>
  );
}
