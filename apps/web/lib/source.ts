import { defineDocs } from "fumadocs-mdx/macro";
import { loader } from "fumadocs-core/source";
import { llms } from "fumadocs-core/source/llms";
import { docsIcon } from "@/lib/docs-icons";

/**
 * The docs at /docs: MDX pages in content/docs. The tool reference (content/docs/tools) is generated from the tool
 * catalog by scripts/gen-tool-docs.mjs before every dev and build run.
 */
const docs = defineDocs({
  dir: "content/docs",
  docs: { postprocess: { includeProcessedMarkdown: true } },
});

export const source = loader({
  baseUrl: "/docs",
  source: docs.toFumadocsSource(),
  // Brand names in `icon` (google_ads, claude, ...) become logos in the sidebar.
  icon: (name) => docsIcon(name),
});

export type DocsPage = NonNullable<ReturnType<typeof source.getPage>>;

/** A page as Markdown, for llms.txt, llms-full.txt and the page's .md version. */
export async function pageMarkdown(page: DocsPage): Promise<string> {
  const body = await page.data.getText("processed");
  return `# ${page.data.title}\n\n${page.data.description ? `> ${page.data.description}\n\n` : ""}Source: ${page.url}\n\n${body}`;
}

/** llms.txt, llms-full.txt and <page>.md for AI tools. */
export const docsLLMs = llms(source, { renderPage: pageMarkdown });
