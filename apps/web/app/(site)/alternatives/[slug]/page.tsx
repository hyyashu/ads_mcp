import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { Band, Cta, PageHero } from "@/components/site/chrome";
import { ALTERNATIVES, CHECKED, PRODUCTS, alternativesBySlug, type Product } from "@/lib/site/alternatives";
import { SITE_URL } from "@/lib/site/data";

export const dynamicParams = false;
export const generateStaticParams = () => ALTERNATIVES.map((a) => ({ slug: a.slug }));

type Props = { params: Promise<{ slug: string }> };
const fmtDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = alternativesBySlug((await params).slug);
  if (!a) return {};
  const t = PRODUCTS[a.target]!;
  const year = CHECKED.slice(0, 4);
  return {
    title: `Best ${t.name} alternatives in ${year} · JackOfAds`,
    description: `${a.list.length + 1} alternatives to ${t.name}, compared on platforms, what the AI can change, how changes are approved and price. Checked ${fmtDate(CHECKED)}.`,
    alternates: { canonical: `/alternatives/${a.slug}` },
  };
}

function ProductCard({ p, rank }: { p: Product; rank: number }) {
  const external = p.url.startsWith("http");
  return (
    <article className="grid gap-4 rounded-xl border bg-surface p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl font-medium tracking-[-0.6px] text-ink-strong">
          {rank}. {p.name}
        </h3>
        <span className="text-sm text-ink-muted">{p.kind}</span>
      </div>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {[
          ["Platforms", p.platforms],
          ["What it can change", p.changes],
          ["How changes are controlled", p.control],
          ["Price", p.price],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="font-medium text-ink">{k}</dt>
            <dd className="text-ink-muted">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm">
        <span className="font-medium text-ink">Best for:</span> <span className="text-ink-muted">{p.bestFor}</span>
      </p>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {external ? (
          <a href={p.url} rel="nofollow noopener" target="_blank" className="inline-flex items-center gap-1 font-medium text-brand hover:text-ink">
            Visit {p.name} <ExternalLink className="size-3.5" />
          </a>
        ) : (
          <Link href="/signup" className="font-medium text-brand hover:text-ink">
            Start free
          </Link>
        )}
        {p.compare ? (
          <Link href={`/compare/${p.compare}`} className="font-medium text-brand hover:text-ink">
            JackOfAds vs {p.name}
          </Link>
        ) : null}
      </div>
    </article>
  );
}

export default async function AlternativesDetail({ params }: Props) {
  const a = alternativesBySlug((await params).slug);
  if (!a) notFound();
  const target = PRODUCTS[a.target]!;
  const list = [PRODUCTS.jackofads!, ...a.list.map((k) => PRODUCTS[k]!)];
  const sources = [...new Set([target, ...list].flatMap((p) => p.sources))];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${target.name} alternatives`,
    itemListElement: list.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: p.url.startsWith("http") ? p.url : `${SITE_URL}${p.url}` })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageHero
        eyebrow="Alternatives"
        title={`The best ${target.name} alternatives in ${CHECKED.slice(0, 4)}`}
        intro={`${target.name}: ${target.kind.charAt(0).toLowerCase()}${target.kind.slice(1)}. If it is not the right fit, here are ${list.length} alternatives, compared on what they connect, what they can change, how changes are approved and what they cost.`}
      />
      <Band title={`Why look beyond ${target.name}?`} intro="Common reasons, from its own pages. It may still be the right choice: it is good at what it is built for.">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <ul className="grid list-disc gap-2.5 pl-5 text-ink-muted marker:text-brand">
            {a.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <div className="rounded-xl border bg-surface p-5 text-sm">
            <p className="font-medium text-ink">{target.name} at a glance</p>
            <p className="mt-2 text-ink-muted">
              <strong className="font-medium text-ink">Platforms:</strong> {target.platforms}
            </p>
            <p className="mt-1 text-ink-muted">
              <strong className="font-medium text-ink">Changes:</strong> {target.control}
            </p>
            <p className="mt-1 text-ink-muted">
              <strong className="font-medium text-ink">Price:</strong> {target.price}
            </p>
            <p className="mt-1 text-ink-muted">
              <strong className="font-medium text-ink">Best for:</strong> {target.bestFor}
            </p>
          </div>
        </div>
      </Band>
      <Band tone="wash" title="At a glance">
        <div className="overflow-x-auto rounded-xl border bg-surface">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b">
                {["Tool", "Platforms", "How changes are controlled", "Price"].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium text-ink">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.key} className="border-b align-top last:border-0">
                  <th scope="row" className="px-4 py-3 font-medium text-ink">
                    {p.name}
                  </th>
                  <td className="px-4 py-3 text-ink-muted">{p.platforms}</td>
                  <td className="px-4 py-3 text-ink-muted">{p.control}</td>
                  <td className="px-4 py-3 text-ink-muted">{p.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Band>
      <Band title={`${list.length} alternatives to ${target.name}`}>
        <div className="grid gap-4">
          {list.map((p, i) => (
            <ProductCard key={p.key} p={p} rank={i + 1} />
          ))}
        </div>
        <p className="mt-6 text-sm text-ink-subtle">
          Checked on {fmtDate(CHECKED)} against each product&apos;s own site:{" "}
          {sources.map((s, i) => (
            <span key={s}>
              {i ? ", " : ""}
              <a href={s} rel="nofollow noopener" target="_blank" className="underline hover:text-brand">
                {s.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
              </a>
            </span>
          ))}
          . We make JackOfAds, listed first. Products change; check their sites for the latest.
        </p>
      </Band>
      <Cta />
    </>
  );
}
