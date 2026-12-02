import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cta, PageHero } from "@/components/site/chrome";
import { MdxArticle } from "@/components/site/mdx-article";
import { COMPARE_PAGES, comparePage } from "@/lib/marketing";
import { fmtDate } from "@/lib/site/products";

export const dynamicParams = false;
export const generateStaticParams = () => COMPARE_PAGES.map((p) => ({ slug: p.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = comparePage((await params).slug);
  if (!p) return {};
  return { title: `${p.title} (${p.checked.slice(0, 4)}) · JackOfAds`, description: p.description, alternates: { canonical: `/compare/${p.slug}` } };
}

export default async function ComparisonPage({ params }: Props) {
  const p = comparePage((await params).slug);
  if (!p) notFound();
  return (
    <>
      <PageHero eyebrow="Compare" title={p.title} intro={p.description ?? ""}>
        <p className="text-sm text-ink-subtle">Checked on {fmtDate(p.checked)} against each product&apos;s own site.</p>
      </PageHero>
      <article className="mx-auto max-w-[1000px] px-4 pb-10">
        <MdxArticle body={p.body} />
      </article>
      <Cta />
    </>
  );
}
