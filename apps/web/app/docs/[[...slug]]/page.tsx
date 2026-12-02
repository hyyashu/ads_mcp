import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createRelativeLink } from "fumadocs-ui/mdx";
import { DocsBody, DocsDescription, DocsPage, DocsTitle, MarkdownCopyButton, ViewOptionsPopover } from "fumadocs-ui/layouts/docs/page";
import { BrandLogo } from "@/components/brand/logos";
import { getMDXComponents } from "@/components/mdx";
import { PLATFORM_BY_SLUG, isBrand } from "@/lib/docs-icons";
import { SITE_URL } from "@/lib/site/data";
import { source } from "@/lib/source";

type Props = { params: Promise<{ slug?: string[] }> };

const markdownUrl = (url: string) => `${url === "/docs" ? "/docs/index" : url}.md`;

export default async function Page({ params }: Props) {
  const page = source.getPage((await params).slug);
  if (!page) notFound();
  const MDX = page.data.body;
  // The page's own logo (platform guides, AI apps), or for a tool page its platform's.
  const brand = isBrand(page.data.icon) ? page.data.icon : page.slugs[0] === "tools" && page.slugs[1] ? PLATFORM_BY_SLUG[page.slugs[1]] : undefined;
  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <DocsTitle className="flex items-center gap-3">
        {brand ? (
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border bg-white">
            <BrandLogo name={brand} size={22} />
          </span>
        ) : null}
        <span className="min-w-0 break-words">{page.data.title}</span>
      </DocsTitle>
      <DocsDescription className="mb-2">{page.data.description}</DocsDescription>
      <div className="mb-6 flex flex-row flex-wrap items-center gap-2 border-b pb-6">
        <MarkdownCopyButton markdownUrl={markdownUrl(page.url)} />
        <ViewOptionsPopover markdownUrl={markdownUrl(page.url)} pageUrl={`${SITE_URL}${page.url}`} />
      </div>
      <DocsBody>
        <MDX components={getMDXComponents({ a: createRelativeLink(source, page) })} />
      </DocsBody>
    </DocsPage>
  );
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = source.getPage((await params).slug);
  if (!page) notFound();
  const section = page.slugs[0] === "tools" && page.slugs.length > 2 ? " · Tool reference" : "";
  return {
    title: page.url === "/docs" ? "JackOfAds docs" : `${page.data.title}${section} · JackOfAds docs`,
    description: page.data.description,
    alternates: { canonical: page.url },
    openGraph: { title: page.data.title, description: page.data.description, url: `${SITE_URL}${page.url}`, type: "article", siteName: "JackOfAds" },
  };
}
