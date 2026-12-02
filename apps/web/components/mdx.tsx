import defaultMdxComponents from "fumadocs-ui/mdx";
import { Step, Steps } from "fumadocs-ui/components/steps";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import type { MDXComponents } from "mdx/types";
import { BrandLogo, type BrandName } from "@/components/brand/logos";

/** A platform or AI app logo inline in text or a table: <Logo name="google_ads" /> */
function Logo({ name, size = 18 }: { name: BrandName; size?: number }) {
  return <BrandLogo name={name} size={size} className="mr-1.5 inline-block align-[-0.2em]" />;
}

/** Components available in every docs page: Fumadocs' defaults (Cards, Callout, code blocks...) plus Steps and Tabs. */
export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Step,
    Steps,
    Tab,
    Tabs,
    Logo,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
