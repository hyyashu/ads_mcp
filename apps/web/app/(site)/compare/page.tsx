import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Band, Cta, PageHero } from "@/components/site/chrome";
import { FeatureMatrix } from "@/components/site/product-blocks";
import { COMPARE_PAGES } from "@/lib/marketing";

export const metadata: Metadata = {
  title: "Compare JackOfAds with other AI ad tools and MCP servers",
  description: "JackOfAds compared with Adspirer, NotFair, Pipeboard, Madgicx, Birch (Revealbot), Optmyzr and Google's Google Ads MCP server: platforms, approvals and price.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  return (
    <>
      <PageHero eyebrow="Compare" title="JackOfAds and the alternatives" intro="Feature by feature, checked against each product's own site. Where another tool is the better fit, the comparison says so." />
      <Band title="Head-to-head comparisons">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {COMPARE_PAGES.map((c) => (
            <Link key={c.slug} href={`/compare/${c.slug}`} className="group grid content-start gap-2 rounded-xl border bg-surface p-6 hover:border-brand/40">
              <h2 className="flex items-center gap-2 text-xl font-medium tracking-[-0.6px] text-ink-strong">
                {c.title} <ArrowRight className="size-4 opacity-0 transition group-hover:opacity-100" />
              </h2>
              <p className="text-ink-muted">{c.description}</p>
            </Link>
          ))}
        </div>
      </Band>
      <Band tone="wash" title="Everything at a glance">
        <FeatureMatrix products={["pipeboard", "adspirer", "notfair", "optmyzr"]} />
      </Band>
      <Cta />
    </>
  );
}
