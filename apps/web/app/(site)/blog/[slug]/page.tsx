import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Cta } from "@/components/site/chrome";
import { getMDXComponents } from "@/components/mdx";
import { CLUSTERS, POSTS, formatDate, postBySlug } from "@/lib/blog";
import { SITE_URL } from "@/lib/site/data";

export const dynamicParams = false;
export const generateStaticParams = () => POSTS.map((p) => ({ slug: p.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = postBySlug((await params).slug);
  if (!p) return {};
  return {
    title: `${p.title} · JackOfAds`,
    description: p.description,
    alternates: { canonical: `/blog/${p.slug}` },
    openGraph: { type: "article", title: p.title, description: p.description, url: `${SITE_URL}/blog/${p.slug}`, publishedTime: p.date, modifiedTime: p.updated ?? p.date, siteName: "JackOfAds" },
  };
}

export default async function PostPage({ params }: Props) {
  const p = postBySlug((await params).slug);
  if (!p) notFound();
  const MDX = p.body;
  const related = POSTS.filter((o) => o.slug !== p.slug && o.cluster === p.cluster).slice(0, 3);
  // Article structured data for search engines.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: p.title,
    description: p.description,
    datePublished: p.date,
    dateModified: p.updated ?? p.date,
    author: { "@type": "Organization", name: p.author },
    publisher: { "@type": "Organization", name: "JackOfAds", url: SITE_URL },
    mainEntityOfPage: `${SITE_URL}/blog/${p.slug}`,
  };
  return (
    <>
      <article className="mx-auto max-w-[760px] px-4 pt-12 pb-8 sm:pt-16">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-brand">
          <ArrowLeft className="size-4" /> {CLUSTERS[p.cluster].title}
        </Link>
        <h1 className="mt-4 text-[clamp(32px,4.6vw,48px)] leading-[1.08] font-medium tracking-[-0.045em] text-ink-strong">{p.title}</h1>
        <p className="mt-4 text-lg text-ink-muted">{p.description}</p>
        <p className="mt-4 text-sm text-ink-subtle">
          {p.author} · <time dateTime={p.date}>{formatDate(p.date)}</time>
          {p.updated && p.updated !== p.date ? (
            <>
              {" "}
              · Updated <time dateTime={p.updated}>{formatDate(p.updated)}</time>
            </>
          ) : null}
        </p>
        <div className="prose mt-10 max-w-none text-ink [&_:is(h2,h3,h4)_a]:text-ink-strong [&_:is(h2,h3,h4)_a]:no-underline prose-headings:font-medium prose-headings:tracking-[-0.03em] prose-headings:text-ink-strong prose-a:text-brand prose-a:no-underline hover:prose-a:underline">
          <MDX components={getMDXComponents()} />
        </div>
      </article>
      {related.length ? (
        <section className="mx-auto max-w-[760px] px-4 pb-4">
          <h2 className="mb-4 text-xl font-medium text-ink-strong">More in {CLUSTERS[p.cluster].title}</h2>
          <div className="grid gap-3">
            {related.map((o) => (
              <Link key={o.slug} href={`/blog/${o.slug}`} className="rounded-xl border bg-surface p-5 hover:border-brand/40">
                <p className="font-medium text-ink">{o.title}</p>
                <p className="mt-1 text-sm text-ink-muted">{o.description}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      <Cta />
    </>
  );
}
