import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Band, CheckList, Cta, PageHero } from "@/components/site/chrome";
import { PLATFORMS, TOOL_COUNT } from "@/lib/site/data";

export const metadata: Metadata = {
  title: "Pricing · JackOfAds",
  description: `JackOfAds is free during early access: all six platforms, all ${TOOL_COUNT} tools and the full approval workflow.`,
  alternates: { canonical: "/pricing" },
};

const FAQ = [
  ["What does early access include?", `Everything: all six platforms, all ${TOOL_COUNT} tools, approvals, automation rules, team roles and the activity log.`],
  ["What happens when early access ends?", "We will publish pricing before early access ends and tell you before anything is charged. Nothing is billed automatically."],
  ["Do you charge a percentage of ad spend?", "No. Your ad spend is paid to Google, Meta and Microsoft as usual; JackOfAds never takes a share of it."],
  ["Do I need a credit card?", "No."],
];

export default function PricingPage() {
  return (
    <>
      <PageHero eyebrow="Pricing" title="Free while we're in early access" intro="Every platform, every tool and the full approval workflow, at no cost. We'll publish pricing before early access ends." />
      <Band>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="grid content-start gap-5 rounded-2xl border bg-surface p-8">
            <span className="w-fit rounded-md bg-brand-tint px-3 py-1 text-sm font-medium text-brand-ink">Early access</span>
            <p className="text-[52px] leading-none font-medium tracking-[-0.05em] text-ink-strong">
              $0 <span className="text-base font-normal tracking-normal text-ink-muted">per month</span>
            </p>
            <CheckList
              items={[
                `All ${PLATFORMS.length} platforms: ${PLATFORMS.map((p) => p.short).join(", ")}`,
                `All ${TOOL_COUNT} tools, reads and changes`,
                "Unlimited approvals and the full activity log",
                "Automation rules for small, low-risk changes",
                "Team members with owner, admin and member roles",
                "Works in Claude, ChatGPT, Cursor, Claude Code, Codex, Gemini CLI and any MCP client",
              ]}
            />
            <Link href="/signup" className="inline-flex w-fit items-center gap-2 rounded-xl border-4 border-border bg-brand px-5 py-2.5 font-medium text-on-brand hover:bg-ink hover:text-bg">
              Start free <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid content-start gap-5 rounded-2xl border bg-brand-wash p-8">
            <span className="w-fit rounded-md bg-surface px-3 py-1 text-sm font-medium text-ink">Agencies and larger teams</span>
            <p className="text-2xl font-medium tracking-[-0.04em] text-ink-strong">Many clients, many accounts</p>
            <p className="text-ink-muted">Running ads for several clients, or need help connecting many accounts? Tell us about your set-up and we&apos;ll help you get started.</p>
            <Link href="/contact" className="inline-flex w-fit items-center gap-2 rounded-xl border bg-surface px-5 py-2.5 font-medium text-ink hover:text-brand">
              Contact us <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </Band>
      <Band title="Questions about pricing">
        <div className="grid gap-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="rounded-xl border bg-surface px-5 py-4">
              <summary className="cursor-pointer font-medium text-ink">{q}</summary>
              <p className="mt-2 text-ink-muted">{a}</p>
            </details>
          ))}
        </div>
      </Band>
      <Cta />
    </>
  );
}
