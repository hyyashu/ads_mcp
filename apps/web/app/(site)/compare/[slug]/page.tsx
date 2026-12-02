import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Band, CheckList, Cta, PageHero } from "@/components/site/chrome";
import Link from "next/link";
import { COMPARISONS } from "@/lib/site/data";
import { ALTERNATIVES, PRODUCTS } from "@/lib/site/alternatives";

export const dynamicParams = false;
export const generateStaticParams = () => COMPARISONS.map((c) => ({ slug: c.slug }));

type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => {
  const { slug } = await params;
  return COMPARISONS.find((c) => c.slug === slug);
};

const fmtDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

export async function generateMetadata(props: Props): Promise<Metadata> {
  const c = await find(props);
  if (!c) return {};
  return { title: `${c.title} · JackOfAds`, description: c.summary, alternates: { canonical: `/compare/${c.slug}` } };
}

export default async function ComparisonPage(props: Props) {
  const c = await find(props);
  if (!c) notFound();
  return (
    <>
      <PageHero eyebrow="Compare" title={c.title} intro={c.summary} />
      <Band>
        <div className="overflow-x-auto rounded-xl border bg-surface">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b">
                <th className="w-[22%] px-5 py-4 font-medium text-ink-muted" />
                <th className="w-[39%] px-5 py-4 font-medium text-brand">JackOfAds</th>
                <th className="w-[39%] px-5 py-4 font-medium text-ink">{c.name}</th>
              </tr>
            </thead>
            <tbody>
              {c.rows.map((r) => (
                <tr key={r.label} className="border-b last:border-0 align-top">
                  <th scope="row" className="px-5 py-4 font-medium text-ink">
                    {r.label}
                  </th>
                  <td className="px-5 py-4 text-ink">{r.us}</td>
                  <td className="px-5 py-4 text-ink-muted">{r.them}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-ink-subtle">
          Checked on {fmtDate(c.checked)} against{" "}
          {c.sources.map((s, i) => (
            <span key={s}>
              {i ? ", " : ""}
              <a href={s} rel="nofollow noopener" target="_blank" className="underline hover:text-brand">
                {s.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
              </a>
            </span>
          ))}
          . Products change; check their site for the latest.
        </p>
        {(() => {
          // The alternatives page for the product this comparison is about, when there is one.
          const alt = ALTERNATIVES.find((x) => PRODUCTS[x.target]?.compare === c.slug);
          return alt ? (
            <p className="mt-3 text-sm">
              <Link href={`/alternatives/${alt.slug}`} className="font-medium text-brand hover:text-ink">
                See all {PRODUCTS[alt.target]!.name} alternatives →
              </Link>
            </p>
          ) : null;
        })()}
      </Band>
      <Band tone="wash" title="Which should you choose?">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid content-start gap-4 rounded-xl border bg-surface p-6">
            <h2 className="text-xl font-medium tracking-[-0.6px] text-brand">Choose JackOfAds if</h2>
            <CheckList items={c.choose.us} />
          </div>
          <div className="grid content-start gap-4 rounded-xl border bg-surface p-6">
            <h2 className="text-xl font-medium tracking-[-0.6px] text-ink-strong">Choose {c.name} if</h2>
            <CheckList items={c.choose.them} />
          </div>
        </div>
      </Band>
      <Cta />
    </>
  );
}
