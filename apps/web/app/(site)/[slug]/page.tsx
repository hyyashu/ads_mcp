import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Info, ShieldCheck } from "lucide-react";
import { Band, CheckList, Cta, LogoDisc, PageHero } from "@/components/site/chrome";
import { ClientGrid, PromptList, SetupSteps, ToolCatalog } from "@/components/site/blocks";
import type { Client, Platform } from "@/lib/site/data";
import { PLATFORM_CLIENT_PAGES, PLATFORMS, USE_CASES, platformBySlug, toolsFor } from "@/lib/site/data";

/**
 * Platform pages (/google-ads-mcp, /meta-ads-mcp, ...) and platform × AI app pages (/google-ads-claude, /meta-ads-chatgpt, ...).
 * Every slug is known at build time; anything else is a 404.
 */
export const dynamicParams = false;
export const generateStaticParams = () => [...PLATFORMS.map((p) => ({ slug: p.slug })), ...PLATFORM_CLIENT_PAGES.map((p) => ({ slug: p.slug }))];

type Props = { params: Promise<{ slug: string }> };

function resolve(slug: string): { platform: Platform; client?: Client } | undefined {
  const platform = platformBySlug(slug);
  if (platform) return { platform };
  const pc = PLATFORM_CLIENT_PAGES.find((p) => p.slug === slug);
  return pc ? { platform: pc.platform, client: pc.client } : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const r = resolve(slug);
  if (!r) return {};
  const { platform: p, client: c } = r;
  const count = toolsFor(p.key).length;
  return c
    ? {
        title: `${p.name} in ${c.name}: connect with MCP · JackOfAds`,
        description: `Connect ${p.name} to ${c.name} in minutes. ${count} ${p.name} tools for reports and changes, with every change approved by you.`,
        alternates: { canonical: `/${slug}` },
      }
    : {
        title: `${p.name} MCP server · JackOfAds`,
        description: `${p.tagline} ${count} tools, works in Claude, ChatGPT, Cursor, Claude Code and Codex.`,
        alternates: { canonical: `/${slug}` },
      };
}

export default async function PlatformPage({ params }: Props) {
  const { slug } = await params;
  const r = resolve(slug);
  if (!r) notFound();
  const { platform: p, client: c } = r;
  const tools = toolsFor(p.key);
  const writes = tools.filter((t) => t.kind === "write").length;
  const useCases = USE_CASES.filter((u) => u.platforms.includes(p.key));

  return (
    <>
      <PageHero
        eyebrow={c ? `${p.name} × ${c.name}` : `${p.name} MCP server`}
        title={c ? `Use ${p.name} in ${c.name}` : p.tagline}
        intro={c ? `Connect your ${p.name} accounts to ${c.name} with JackOfAds. ${p.intro}` : p.intro}
        logos={
          <>
            <LogoDisc name={p.logo} size={52} />
            {c ? (
              <>
                <span className="text-xl text-ink-subtle">+</span>
                <LogoDisc name={c.logo} size={52} />
              </>
            ) : null}
          </>
        }
      >
        <div className="flex flex-wrap gap-2 pt-1">
          <Link href="/signup" className="inline-flex items-center gap-2 rounded-xl border-4 border-border bg-brand px-5 py-2.5 font-medium text-on-brand hover:bg-ink hover:text-bg">
            Start free <ArrowRight className="size-4" />
          </Link>
          <a href="#tools" className="inline-flex items-center gap-2 rounded-xl px-5 py-3 font-medium text-ink hover:text-brand">
            See all {tools.length} tools
          </a>
        </div>
      </PageHero>

      {c ? (
        <Band title={`Set up ${c.name}`} intro={`Connect ${p.name} in the JackOfAds dashboard first, then add JackOfAds to ${c.name}.`}>
          <SetupSteps client={c} />
          {c.notes ? (
            <p className="mt-4 flex items-start gap-2.5 rounded-xl border bg-brand-wash p-4 text-sm text-ink-muted">
              <Info className="mt-0.5 size-4 shrink-0 text-brand" /> {c.notes}
            </p>
          ) : null}
        </Band>
      ) : null}

      <Band tone={c ? "wash" : undefined} title={`What you can do with ${p.name}`}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {p.jobs.map((j) => (
            <div key={j.title} className="grid content-start gap-3 rounded-xl border bg-surface p-6">
              <h3 className="text-xl font-medium tracking-[-0.6px] text-ink-strong">{j.title}</h3>
              <p className="text-ink-muted">{j.text}</p>
              <div className="flex flex-wrap gap-1.5">
                {j.tools.map((t) => (
                  <code key={t} className="rounded bg-surface-muted px-2 py-0.5 text-xs text-ink">
                    {t}
                  </code>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Band>

      <Band tone={c ? undefined : "wash"} title={c ? `Ask ${c.name}` : "Ask in your own words"}>
        <PromptList prompts={p.prompts} />
      </Band>

      <Band title="Safe by default">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="grid content-start gap-3">
            <ShieldCheck className="size-7 text-brand" />
            <p className="text-lg text-ink">
              {writes > 0
                ? `${writes} of the ${tools.length} ${p.name} tools make changes. Each change waits in your approval queue for a person, unless it fits an automation rule you set.`
                : `All ${tools.length} ${p.name} tools read data; none of them change your account.`}
            </p>
            <Link href="/security" className="w-fit font-medium text-brand hover:text-ink">
              How approvals work →
            </Link>
          </div>
          <CheckList
            items={[
              p.connectNote,
              "Connect read only if you only want reports; change tools are then hidden from the AI.",
              "Reports are fetched live and not stored.",
              "Disconnect at any time from the dashboard to revoke access.",
            ]}
          />
        </div>
      </Band>

      <section id="tools" className="scroll-mt-20">
        <Band tone="wash" title={`All ${tools.length} ${p.name} tools`} intro="The full list your AI app sees after you connect.">
          <ToolCatalog platform={p} />
        </Band>
      </section>

      {useCases.length ? (
        <Band title="Use cases">
          <div className="grid gap-3 md:grid-cols-2">
            {useCases.map((u) => (
              <Link key={u.slug} href={`/use-cases/${u.slug}`} className="rounded-xl border bg-surface p-5 hover:border-brand/40">
                <p className="font-medium text-ink">{u.title}</p>
                <p className="mt-1 text-sm text-ink-muted">{u.summary}</p>
              </Link>
            ))}
          </div>
        </Band>
      ) : null}

      <Band tone={useCases.length ? "wash" : undefined} title={c ? `${p.name} in other AI apps` : `Use ${p.name} in your AI app`}>
        <ClientGrid platform={p} />
      </Band>

      <Cta />
    </>
  );
}
