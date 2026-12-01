import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Band, Cta, PageHero } from "@/components/site/chrome";
import { COMPARISONS } from "@/lib/site/data";

export const metadata: Metadata = {
  title: "Compare · JackOfAds",
  description: "How JackOfAds compares with other MCP servers for ads and search: NotFair, Adspirer and Google's open-source Google Ads MCP server.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  return (
    <>
      <PageHero eyebrow="Compare" title="JackOfAds and the alternatives" intro="Honest comparisons, checked against each product's own site and dated. Where another tool is the better fit, we say so." />
      <Band>
        <div className="grid gap-4 md:grid-cols-3">
          {COMPARISONS.map((c) => (
            <Link key={c.slug} href={`/compare/${c.slug}`} className="group grid content-start gap-3 rounded-xl border bg-surface p-6 hover:border-brand/40">
              <h2 className="flex items-center gap-2 text-xl font-medium tracking-[-0.6px] text-ink-strong">
                {c.title} <ArrowRight className="size-4 opacity-0 transition group-hover:opacity-100" />
              </h2>
              <p className="text-ink-muted">{c.summary}</p>
            </Link>
          ))}
        </div>
      </Band>
      <Cta />
    </>
  );
}
