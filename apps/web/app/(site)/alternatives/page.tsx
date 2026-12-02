import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Band, Cta, PageHero } from "@/components/site/chrome";
import { ALTERNATIVES, PRODUCTS } from "@/lib/site/alternatives";

export const metadata: Metadata = {
  title: "Alternatives to AI ad tools and MCP servers · JackOfAds",
  description: "Alternatives to Adspirer, NotFair, Pipeboard, Madgicx, Revealbot (Birch), Optmyzr and Google's Google Ads MCP server, compared on platforms, approvals and price.",
  alternates: { canonical: "/alternatives" },
};

export default function AlternativesPage() {
  return (
    <>
      <PageHero eyebrow="Alternatives" title="Looking for an alternative?" intro="Honest lists of the options next to each AI ad tool and MCP server, checked against every product's own site." />
      <Band>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ALTERNATIVES.map((a) => {
            const t = PRODUCTS[a.target]!;
            return (
              <Link key={a.slug} href={`/alternatives/${a.slug}`} className="group grid content-start gap-2 rounded-xl border bg-surface p-6 hover:border-brand/40">
                <h2 className="flex items-center gap-2 text-xl font-medium tracking-[-0.6px] text-ink-strong">
                  {t.name} alternatives <ArrowRight className="size-4 opacity-0 transition group-hover:opacity-100" />
                </h2>
                <p className="text-ink-muted">{t.kind}</p>
              </Link>
            );
          })}
        </div>
        <p className="mt-6 text-ink-muted">
          Want a head-to-head instead? See the <Link href="/compare" className="font-medium text-brand hover:text-ink">comparisons</Link>.
        </p>
      </Band>
      <Cta />
    </>
  );
}
