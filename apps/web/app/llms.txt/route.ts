import { docsLLMs } from "@/lib/source";

/** /llms.txt: an index of the docs for AI tools, linking to each page's Markdown. */
export const revalidate = false;
export async function GET() {
  return (await docsLLMs.serve("/llms.txt"))!;
}
