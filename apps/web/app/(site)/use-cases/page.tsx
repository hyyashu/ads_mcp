import type { Metadata } from "next";
import Link from "next/link";
import { Band, Cta, LogoDisc, PageHero } from "@/components/site/chrome";
import { USE_CASES, platformByKey } from "@/lib/site/data";

export const metadata: Metadata = {
  title: "Use cases · JackOfAds",
  description: "Workflows you can run from Claude, ChatGPT or Cursor with JackOfAds: wasted spend, search terms, creative fatigue, tracking audits, weekly reports and more.",
  alternates: { canonical: "/use-cases" },
};

export default function UseCasesPage() {
  return (
    <>
      <PageHero eyebrow="Use cases" title="Hand your AI the busywork" intro="Each of these is one question to your AI app. It reads live data, does the analysis and proposes the changes; you approve them." />
      <Band>
        <div className="grid gap-4 md:grid-cols-2">
          {USE_CASES.map((u) => (
            <Link key={u.slug} href={`/use-cases/${u.slug}`} className="grid content-start gap-3 rounded-xl border bg-surface p-6 hover:border-brand/40">
              <div className="flex gap-2">
                {u.platforms.map((k) => (
                  <LogoDisc key={k} name={platformByKey(k).logo} size={34} />
                ))}
              </div>
              <h2 className="text-xl font-medium tracking-[-0.6px] text-ink-strong">{u.title}</h2>
              <p className="text-ink-muted">{u.summary}</p>
            </Link>
          ))}
        </div>
      </Band>
      <Cta />
    </>
  );
}
