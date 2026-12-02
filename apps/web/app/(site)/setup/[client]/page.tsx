import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Info } from "lucide-react";
import { Band, Cta, LogoDisc, PageHero } from "@/components/site/chrome";
import { PromptList, SetupSteps } from "@/components/site/blocks";
import { CLIENTS, PLATFORMS } from "@/lib/site/data";

export const dynamicParams = false;
export const generateStaticParams = () => CLIENTS.map((c) => ({ client: c.slug }));

type Props = { params: Promise<{ client: string }> };
const find = async ({ params }: Props) => {
  const { client } = await params;
  return CLIENTS.find((c) => c.slug === client);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const c = await find(props);
  if (!c) return {};
  return {
    title: `Connect JackOfAds to ${c.name}`,
    description: `${c.summary} Then ask ${c.name} about Google Ads, Meta Ads, Search Console, GA4, Tag Manager and Bing.`,
    alternates: { canonical: `/setup/${c.slug}` },
  };
}

export default async function ClientSetupPage(props: Props) {
  const c = await find(props);
  if (!c) notFound();
  return (
    <>
      <PageHero eyebrow="Setup guide" title={`Connect JackOfAds to ${c.name}`} intro={c.summary} logos={<LogoDisc name={c.logo} size={52} />} />
      <Band>
        <SetupSteps client={c} />
        {c.notes ? (
          <p className="mt-4 flex items-start gap-2.5 rounded-xl border bg-brand-wash p-4 text-sm text-ink-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-brand" /> {c.notes}
          </p>
        ) : null}
        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <BookOpen className="size-4 text-brand" />
          <Link href={`/docs/ai-apps/${c.slug}`} className="font-medium text-brand hover:text-ink">{c.name} guide in the docs</Link>
          <Link href="/docs/concepts/approvals" className="font-medium text-brand hover:text-ink">How approvals work</Link>
          <Link href="/docs/tools" className="font-medium text-brand hover:text-ink">Tool reference</Link>
        </p>
      </Band>
      <Band tone="wash" title={`Use ${c.name} with each platform`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORMS.map((p) => (
            <Link key={p.key} href={`/${p.base}-${c.slug}`} className="flex items-center gap-3 rounded-xl border bg-surface p-4 font-medium text-ink hover:border-brand/40 hover:text-brand">
              <LogoDisc name={p.logo} size={40} /> {p.name} in {c.name}
            </Link>
          ))}
        </div>
      </Band>
      <Band title="Try asking">
        <PromptList prompts={PLATFORMS.slice(0, 4).map((p) => p.prompts[0])} />
      </Band>
      <Cta />
    </>
  );
}
