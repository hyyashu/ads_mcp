import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Rocket, ShieldCheck, Workflow } from "lucide-react";
import { Band, Code, PageHero } from "@/components/site/chrome";
import { ClientGrid } from "@/components/site/blocks";
import { MCP_URL } from "@/lib/site/data";

export const metadata: Metadata = {
  title: "Docs · JackOfAds",
  description: "Set up JackOfAds in Claude, ChatGPT, Cursor, Claude Code or Codex, connect your ad and search accounts, and learn how approvals work.",
  alternates: { canonical: "/docs" },
};

export default function DocsPage() {
  return (
    <>
      <PageHero eyebrow="Docs" title="Set up JackOfAds" intro="One address works in every AI app that supports remote MCP servers. Pick your app for step-by-step instructions.">
        <div className="grid max-w-[560px] gap-2">
          <p className="text-sm font-medium text-ink">MCP server address</p>
          <Code>{MCP_URL}</Code>
        </div>
      </PageHero>
      <Band title="Choose your AI app">
        <ClientGrid />
      </Band>
      <Band tone="wash" title="Guides">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { href: "/docs/quickstart", icon: Rocket, title: "Quickstart", text: "Create an account, connect a platform and ask your first question." },
            { href: "/security", icon: ShieldCheck, title: "Approvals and security", text: "How changes are held, approved and checked before they run." },
            { href: "/use-cases", icon: Workflow, title: "Use cases", text: "Ready-made workflows: wasted spend, creative fatigue, tracking audits and more." },
          ].map(({ href, icon: Icon, title, text }) => (
            <Link key={href} href={href} className="group rounded-xl border bg-surface p-6 hover:border-brand/40">
              <Icon className="size-6 text-brand" />
              <h2 className="mt-3 mb-2 flex items-center gap-2 text-xl font-medium tracking-[-0.6px] text-ink-strong">
                {title} <ArrowRight className="size-4 opacity-0 transition group-hover:opacity-100" />
              </h2>
              <p className="text-ink-muted">{text}</p>
            </Link>
          ))}
        </div>
      </Band>
    </>
  );
}
