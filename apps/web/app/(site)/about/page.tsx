import type { Metadata } from "next";
import Link from "next/link";
import { Band, Cta, LogoDisc, PageHero } from "@/components/site/chrome";
import { PLATFORMS, TOOL_COUNT } from "@/lib/site/data";

export const metadata: Metadata = {
  title: "About · JackOfAds",
  description: "JackOfAds connects AI apps to ad and search accounts, with a person approving every change.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About"
        title="AI should do the work. People should make the calls."
        intro="JackOfAds connects the AI apps people already use, like Claude, ChatGPT and Cursor, to their ad and search accounts. The AI reads, analyses and proposes; a person approves every change."
      />
      <Band title="What we believe">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["Approval is not optional", "Ad accounts spend real money. Every change goes through an approval queue enforced by the server, not by trusting the AI to ask first."],
            ["Your data stays yours", "Reports are read live and not stored. Tokens are encrypted and you can revoke them at any time."],
            ["Open standards", "JackOfAds speaks the Model Context Protocol (MCP), so it works with any AI app that supports it, not one vendor's."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-xl border bg-surface p-6">
              <h2 className="mb-2 text-xl font-medium tracking-[-0.6px] text-ink-strong">{t}</h2>
              <p className="text-ink-muted">{d}</p>
            </div>
          ))}
        </div>
      </Band>
      <Band tone="wash" title={`${PLATFORMS.length} platforms, ${TOOL_COUNT} tools`} intro="Built on each platform's official API.">
        <div className="flex flex-wrap gap-3">
          {PLATFORMS.map((p) => (
            <Link key={p.key} href={`/${p.slug}`} className="flex items-center gap-3 rounded-xl border bg-surface py-2 pr-4 pl-2 font-medium text-ink hover:text-brand">
              <LogoDisc name={p.logo} size={36} /> {p.name}
            </Link>
          ))}
        </div>
      </Band>
      <Cta />
    </>
  );
}
