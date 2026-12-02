import { docsLLMs } from "@/lib/source";

/** /llms-full.txt: every docs page in one Markdown file, for AI tools. */
export const revalidate = false;
export async function GET() {
  return (await docsLLMs.serve("/llms-full.txt"))!;
}
