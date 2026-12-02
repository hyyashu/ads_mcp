import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cta, PageHero } from "@/components/site/chrome";
import { MdxArticle } from "@/components/site/mdx-article";
import { ALTERNATIVE_PAGES, alternativesPage } from "@/lib/marketing";
import { SITE_URL } from "@/lib/site/data";
import { fmtDate, product } from "@/lib/site/products";

export const dynamicParams = false;
export const generateStaticParams = () => ALTERNATIVE_PAGES.map((p) => ({ slug: p.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = alternativesPage((await params).slug);
  if (!p) return {};
  return { title: `${p.title} · JackOfAds`, description: p.description, alternates: { canonical: `/alternatives/${p.slug}` } };
}

export default async function AlternativesDetail({ params }: Props) {
  const p = alternativesPage((await params).slug);
  if (!p) notFound();
  const list = ["jackofads", ...p.list].map(product);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: p.title,
    itemListElement: list.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, url: x.url.startsWith("http") ? x.url : `${SITE_URL}${x.url}` })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageHero eyebrow="Alternatives" title={p.title} intro={p.description ?? ""}>
        <p className="text-sm text-ink-subtle">Checked on {fmtDate(p.checked)} against each product&apos;s own site.</p>
      </PageHero>
      <article className="mx-auto max-w-[1000px] px-4 pb-10">
        <MdxArticle body={p.body} />
      </article>
      <Cta />
    </>
  );
}
