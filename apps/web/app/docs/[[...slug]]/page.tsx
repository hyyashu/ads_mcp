import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createRelativeLink } from "fumadocs-ui/mdx";
import { DocsBody, DocsDescription, DocsPage, DocsTitle, MarkdownCopyButton, ViewOptionsPopover } from "fumadocs-ui/layouts/docs/page";
import { getMDXComponents } from "@/components/mdx";
import { SITE_URL } from "@/lib/site/data";
import { source } from "@/lib/source";

type Props = { params: Promise<{ slug?: string[] }> };

const markdownUrl = (url: string) => `${url === "/docs" ? "/docs/index" : url}.md`;

export default async function Page({ params }: Props) {
  const page = source.getPage((await params).slug);
  if (!page) notFound();
  const MDX = page.data.body;
  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <DocsTitle>{page.data.title}</DocsTitle>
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
