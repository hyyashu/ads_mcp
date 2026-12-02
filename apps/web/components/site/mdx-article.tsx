import type { MDXContent } from "mdx/types";
import { getMDXComponents } from "@/components/mdx";
import { productMdxComponents } from "@/components/site/product-blocks";

/** An MDX body on a marketing page: article typography, plus the product data components. */
export function MdxArticle({ body: Body }: { body: MDXContent }) {
  return (
    <div className="prose max-w-none text-ink [&_:is(h2,h3,h4)_a]:text-ink-strong [&_:is(h2,h3,h4)_a]:no-underline prose-headings:font-medium prose-headings:tracking-[-0.03em] prose-headings:text-ink-strong prose-a:text-brand prose-a:no-underline hover:prose-a:underline">
      <Body components={getMDXComponents(productMdxComponents)} />
    </div>
  );
}
