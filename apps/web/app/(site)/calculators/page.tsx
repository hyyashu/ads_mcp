import type { Metadata } from "next";
import Link from "next/link";
import { Calculator as CalcIcon } from "lucide-react";
import { Band, Cta, PageHero } from "@/components/site/chrome";
import { CALCULATORS } from "@/lib/site/calculators";

export const metadata: Metadata = {
  title: "Free ad calculators: ROAS, break-even ROAS, CPC, CTR, CPA · JackOfAds",
  description: "Free calculators for paid ads: ROAS, break-even ROAS, cost per click, click-through rate, cost per acquisition and wasted ad spend. No sign-up.",
  alternates: { canonical: "/calculators" },
};

export default function CalculatorsPage() {
  return (
    <>
      <PageHero eyebrow="Free tools" title="Ad calculators" intro="The numbers behind every ad account, worked out in seconds. Free, no sign-up, nothing stored." />
      <Band>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CALCULATORS.map((c) => (
            <Link key={c.slug} href={`/calculators/${c.slug}`} className="grid content-start gap-3 rounded-xl border bg-surface p-6 hover:border-brand/40">
              <span className="inline-grid size-10 place-items-center rounded-md bg-brand-wash text-brand">
                <CalcIcon className="size-5" />
              </span>
              <h2 className="text-xl font-medium tracking-[-0.6px] text-ink-strong">{c.name}</h2>
              <p className="text-ink-muted">{c.description}</p>
            </Link>
          ))}
        </div>
      </Band>
      <Cta title="Get these numbers from your live accounts" text="Connect Google Ads or Meta and ask your AI app: it reads the real figures and works them out for every campaign." />
    </>
  );
}
