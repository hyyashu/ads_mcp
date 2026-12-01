import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { BrandLogo, type BrandName } from "@/components/brand/logos";

const WORKS_WITH: [string, BrandName][] = [
  ["Claude", "claude"],
  ["Google Ads", "google_ads"],
  ["ChatGPT", "chatgpt"],
  ["Meta Ads", "meta_ads"],
  ["Cursor", "cursor"],
  ["Search Console", "google_search_console"],
  ["Codex", "codex"],
  ["Google Analytics 4", "google_analytics"],
  ["Claude Code", "claude_code"],
  ["Tag Manager", "google_tag_manager"],
  ["Bing Webmaster", "bing_webmaster"],
];

/** Left panel of the auth pages: what JackOfAds does, shown as one pending change and the chat that asked for it. */
export function AuthAside() {
  return (
    <section aria-label="About JackOfAds" className="relative hidden flex-col overflow-hidden bg-gradient-to-br from-brand-tint via-brand-wash to-bg px-11 py-8 lg:flex">
      <Link href="/" className="flex items-center gap-2.5 text-xl font-medium tracking-[-0.8px] text-ink-strong" aria-label="JackOfAds home">
        <Logo size={30} />
        JackOfAds
      </Link>

      <div className="flex flex-1 flex-col items-center justify-center gap-12 py-10">
        <h2 className="text-center text-[clamp(32px,3.4vw,44px)] leading-[1.08] font-medium tracking-[-0.05em] text-ink-strong">
          Your ads, run by your AI.
          <br />
          <span className="text-brand">Approved by you.</span>
        </h2>

        <div className="relative w-full max-w-[520px]" aria-hidden="true">
          {/* The request, as it looks in the AI app */}
          <div className="ml-auto w-[78%] rounded-2xl rounded-br-sm bg-ink px-4 py-3 text-sm text-bg shadow-elevated">
            Lower the bids on keywords that cost over $50 per conversion this month.
          </div>
          <div className="mt-2 flex items-center justify-end gap-1.5 text-xs text-ink-muted">
            <span className="size-1.5 rounded-full bg-brand" /> Claude · connected to JackOfAds
          </div>

          {/* The change it queued */}
          <div className="mt-5 w-[88%] rounded-xl border bg-surface p-4 shadow-elevated">
            <div className="flex items-center gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-muted">
                <BrandLogo name="google_ads" size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink">Lower bids on 4 keywords</p>
                <p className="text-xs text-ink-muted">Google Ads · Brand + Generic · Search</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-warning-tint px-2 py-0.5 text-xs font-medium text-warning">
                <span className="size-1.5 rounded-full bg-current" />
                Pending
              </span>
            </div>
            <div className="mt-3 divide-y rounded-lg border text-[13px]">
              {[
                ["ad management software", "$4.20", "$3.40"],
                ["ppc automation tool", "$3.80", "$3.05"],
              ].map(([kw, from, to]) => (
                <div key={kw} className="flex justify-between gap-3 px-3 py-2">
                  <span className="truncate text-ink-muted">{kw}</span>
                  <span className="whitespace-nowrap tabular-nums">
                    <s className="text-ink-subtle">{from}</s> → <b className="font-medium text-ink">{to}</b>
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <span className="rounded-lg border border-input px-3 py-1.5 text-xs font-medium text-ink">Reject</span>
              <span className="rounded-lg border-[3px] border-border bg-brand px-3 py-1 text-xs font-medium text-on-brand">Approve</span>
            </div>
          </div>
        </div>

        <div className="flex w-full max-w-[560px] items-center gap-4">
          <span className="shrink-0 text-[11px] font-medium tracking-wide text-ink-muted uppercase">Works with</span>
          <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
            <div className="flex w-max animate-[marquee_40s_linear_infinite] gap-2 motion-reduce:animate-none">
              {[...WORKS_WITH, ...WORKS_WITH].map(([name, logo], i) => (
                <span key={i} className="flex items-center gap-1.5 rounded-full border bg-surface py-1 pr-3 pl-2 text-xs font-medium whitespace-nowrap text-ink" aria-hidden={i >= WORKS_WITH.length}>
                  <BrandLogo name={logo} size={14} />
                  {name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-ink/10 pt-4 text-[13px] text-ink-muted">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="size-4 text-brand" /> Every change waits for your approval
        </span>
        <span className="flex items-center gap-1.5 rounded-full border border-brand/40 bg-surface px-3 py-1 font-medium text-ink">
          <Check className="size-3.5 text-brand" /> Free in early access
        </span>
      </div>
    </section>
  );
}
