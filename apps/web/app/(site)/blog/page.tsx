import type { Metadata } from "next";
import Link from "next/link";
import { Band, Cta, PageHero } from "@/components/site/chrome";
import { CLUSTERS, POSTS, formatDate, type Cluster } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog · JackOfAds",
  description: "Guides to running Google Ads, Meta Ads, Search Console and GA4 from Claude, ChatGPT and other AI apps: setup how-tos, MCP explained, and honest tool round-ups.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  return (
    <>
      <PageHero eyebrow="Blog" title="AI for ads and search, in practice" intro="How to connect AI apps to your ad accounts, what MCP changes for paid media, and which tools are worth it." />
      {(Object.keys(CLUSTERS) as Cluster[]).map((key, i) => {
        const posts = POSTS.filter((p) => p.cluster === key);
        if (!posts.length) return null;
        return (
          <Band key={key} tone={i % 2 ? "wash" : undefined} title={CLUSTERS[key].title} intro={CLUSTERS[key].intro}>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <Link key={p.slug} href={`/blog/${p.slug}`} className="grid content-start gap-2 rounded-xl border bg-surface p-6 hover:border-brand/40">
                  <time dateTime={p.date} className="text-sm text-ink-subtle">
                    {formatDate(p.date)}
                  </time>
                  <h2 className="text-xl leading-snug font-medium tracking-[-0.6px] text-ink-strong">{p.title}</h2>
                  <p className="text-ink-muted">{p.description}</p>
                </Link>
              ))}
            </div>
          </Band>
        );
      })}
      <Cta />
    </>
  );
}
