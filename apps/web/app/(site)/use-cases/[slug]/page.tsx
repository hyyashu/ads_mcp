import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Band, Cta, LogoDisc, PageHero } from "@/components/site/chrome";
import { PromptList } from "@/components/site/blocks";
import { TOOLS, USE_CASES, platformByKey } from "@/lib/site/data";

export const dynamicParams = false;
export const generateStaticParams = () => USE_CASES.map((u) => ({ slug: u.slug }));

type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => {
  const { slug } = await params;
  return USE_CASES.find((u) => u.slug === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const u = await find(props);
  if (!u) return {};
  return { title: `${u.title} · JackOfAds`, description: u.summary, alternates: { canonical: `/use-cases/${u.slug}` } };
}

export default async function UseCasePage(props: Props) {
  const u = await find(props);
  if (!u) notFound();
  const tools = u.tools.map((n) => TOOLS.find((t) => t.name === n)!);
  const related = USE_CASES.filter((o) => o.slug !== u.slug && o.platforms.some((k) => u.platforms.includes(k))).slice(0, 4);
  return (
    <>
      <PageHero
        eyebrow="Use case"
        title={u.title}
        intro={u.summary}
        logos={u.platforms.map((k) => (
          <LogoDisc key={k} name={platformByKey(k).logo} size={46} />
        ))}
      />
      <Band>
        <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="grid content-start gap-3">
            <h2 className="text-2xl font-medium tracking-[-0.04em] text-ink-strong">The problem</h2>
            <p className="text-lg text-ink-muted">{u.problem}</p>
          </div>
          <div className="grid content-start gap-3">
            <h2 className="text-2xl font-medium tracking-[-0.04em] text-ink-strong">How it works</h2>
            <ol className="grid gap-2.5">
              {u.steps.map((s, i) => (
                <li key={s} className="flex items-start gap-3 text-ink-muted">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-tint text-sm font-medium text-brand-ink">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Band>
      <Band tone="wash" title="Ask your AI">
        <PromptList prompts={[u.prompt]} />
      </Band>
      <Band title="Tools it uses">
        <ul className="divide-y rounded-xl border bg-surface">
          {tools.map((t) => (
            <li key={t.name} className="grid gap-1 px-5 py-4 sm:grid-cols-[minmax(0,280px)_minmax(0,1fr)] sm:gap-4">
              <code className="text-[13px] text-ink">{t.name}</code>
              <span className="text-sm text-ink-muted">
                {t.description} {t.kind === "write" ? <strong className="font-medium text-ink">Waits for approval.</strong> : null}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          {u.platforms.map((k) => {
            const p = platformByKey(k);
            return (
              <Link key={k} href={`/${p.slug}`} className="font-medium text-brand hover:text-ink">
                All {p.name} tools →
              </Link>
            );
          })}
        </div>
      </Band>
      {related.length ? (
        <Band tone="wash" title="Related use cases">
          <div className="grid gap-3 md:grid-cols-2">
            {related.map((o) => (
              <Link key={o.slug} href={`/use-cases/${o.slug}`} className="rounded-xl border bg-surface p-5 hover:border-brand/40">
                <p className="font-medium text-ink">{o.title}</p>
                <p className="mt-1 text-sm text-ink-muted">{o.summary}</p>
              </Link>
            ))}
          </div>
        </Band>
      ) : null}
      <Cta />
    </>
  );
}
