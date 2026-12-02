import { notFound } from "next/navigation";
import { docsLLMs, source } from "@/lib/source";

/** /docs/<page>.md (rewritten here by next.config.ts): one docs page as Markdown, for AI tools and "Copy Markdown". */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  const res = await docsLLMs.serve(path === "index" ? "/docs.md" : `/docs/${path}.md`);
  if (!res) notFound();
  return res;
}

export function generateStaticParams() {
  return source.getPages().map((p) => ({ path: p.slugs.length ? p.slugs : ["index"] }));
}
