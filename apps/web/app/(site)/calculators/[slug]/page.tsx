import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageSquareText } from "lucide-react";
import { Band, Cta, PageHero } from "@/components/site/chrome";
import { CalculatorWidget } from "@/components/site/calculator";
import { CALCULATORS, calculatorBySlug } from "@/lib/site/calculators";
import { SITE_URL, TOOLS } from "@/lib/site/data";
import { toolDocsUrl } from "@/components/site/blocks";
import { platformByKey } from "@/lib/site/data";

export const dynamicParams = false;
export const generateStaticParams = () => CALCULATORS.map((c) => ({ slug: c.slug }));

type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => calculatorBySlug((await params).slug);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const c = await find(props);
  if (!c) return {};
  return { title: `${c.title} · JackOfAds`, description: c.description, alternates: { canonical: `/calculators/${c.slug}` } };
}

export default async function CalculatorPage(props: Props) {
  const c = await find(props);
  if (!c) notFound();
  const others = CALCULATORS.filter((o) => o.slug !== c.slug);
  const tools = c.ask.tools.map((name) => TOOLS.find((t) => t.name === name)).filter((t) => t !== undefined);
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "WebApplication", name: c.name, url: `${SITE_URL}/calculators/${c.slug}`, applicationCategory: "BusinessApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, description: c.description },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: c.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageHero eyebrow="Free calculator" title={c.title} intro={c.description} />
      <section className="mx-auto max-w-[1200px] px-4 pb-6">
        <CalculatorWidget slug={c.slug} />
      </section>
      <Band title="How it works">
        <div className="grid max-w-[760px] gap-4 text-ink-muted">
          <p className="rounded-lg border bg-surface px-4 py-3 font-medium text-ink">{c.formula}</p>
          {c.explain.map((p) => (
            <p key={p.slice(0, 40)}>{p}</p>
          ))}
          <p>
            <strong className="font-medium text-ink">Example.</strong> {c.example}
          </p>
        </div>
      </Band>
      <Band tone="wash" title="Get it from your live accounts" intro="With JackOfAds connected, ask your AI app and it reads the real figures from Google Ads or Meta, for every campaign at once.">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <p className="flex items-start gap-3 rounded-xl border bg-surface p-5 text-ink">
            <MessageSquareText className="mt-0.5 size-5 shrink-0 text-brand" /> “{c.ask.prompt}”
          </p>
          <div className="rounded-xl border bg-surface p-5">
            <p className="mb-2 text-sm font-medium text-ink-muted">Tools it uses</p>
            <ul className="grid gap-1.5">
              {tools.map((t) => (
                <li key={t.name}>
                  <Link href={toolDocsUrl(platformByKey(t.platform).base, t.name)} className="text-ink hover:text-brand">
                    <code className="text-[13px]">{t.name}</code>
                  </Link>{" "}
                  <span className="text-sm text-ink-muted">· {t.title}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Band>
      <Band title="Questions">
        <div className="grid max-w-[860px] gap-3">
          {c.faq.map(([q, a]) => (
            <details key={q} className="rounded-xl border bg-surface px-5 py-4">
              <summary className="cursor-pointer font-medium text-ink">{q}</summary>
              <p className="mt-2 text-ink-muted">{a}</p>
            </details>
          ))}
        </div>
      </Band>
      <Band tone="wash" title="More calculators">
        <div className="flex flex-wrap gap-2">
          {others.map((o) => (
            <Link key={o.slug} href={`/calculators/${o.slug}`} className="rounded-lg border bg-surface px-4 py-2 font-medium text-ink hover:text-brand">
              {o.name}
            </Link>
          ))}
        </div>
      </Band>
      <Cta />
    </>
  );
}
