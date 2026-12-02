import Link from "next/link";
import { ArrowRight, Check, ExternalLink, Minus, Sparkles, X } from "lucide-react";
import { FEATURES, WHY_JACKOFADS, fmtDate, product, type Value } from "@/lib/site/products";
import { alternativesFor, compareFor } from "@/lib/marketing";

/**
 * MDX components for comparison and alternatives pages. Facts come from lib/site/products.ts; JackOfAds is always shown
 * first and highlighted as our pick. All of them opt out of the article's typography (not-prose).
 */

const US = "jackofads";

function Cell({ value, ours }: { value: Value; ours: boolean }) {
  if (value === true)
    return (
      <span className={`inline-flex items-center gap-1.5 font-medium ${ours ? "text-brand" : "text-ink"}`}>
        <Check className="size-4 shrink-0" strokeWidth={2.5} /> Yes
      </span>
    );
  if (value === false)
    return (
      <span className="inline-flex items-center gap-1.5 text-ink-subtle">
        <X className="size-4 shrink-0" /> No
      </span>
    );
  return (
    <span className="inline-flex items-start gap-1.5 text-ink-muted">
      <Minus className="mt-0.5 size-4 shrink-0 text-ink-subtle" /> {value}
    </span>
  );
}

function OurPickBadge() {
  return (
    <span className="inline-flex w-fit items-center gap-1 rounded-full bg-brand px-2.5 py-0.5 text-xs font-medium text-on-brand">
      <Sparkles className="size-3" /> Our pick
    </span>
  );
}

/** Feature by feature, JackOfAds first in a highlighted column. */
export function FeatureMatrix({ products }: { products: string[] }) {
  const list = [US, ...products.filter((k) => k !== US)].map(product);
  return (
    <div className="not-prose my-8 overflow-x-auto rounded-2xl border bg-surface">
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-sm">
        <thead>
          <tr>
            <th className="w-[34%] border-b px-4 py-4 font-medium text-ink-muted">Feature</th>
            {list.map((p) => (
              <th key={p.key} className={`border-b px-4 py-4 align-bottom ${p.key === US ? "bg-brand-wash" : ""}`}>
                <span className="grid gap-1.5">
                  {p.key === US ? <OurPickBadge /> : null}
                  <span className={`text-base font-medium ${p.key === US ? "text-brand-ink" : "text-ink-strong"}`}>{p.short}</span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {FEATURES.map((f, i) => (
            <tr key={f.key}>
              <th scope="row" className={`px-4 py-3 font-medium text-ink ${i < FEATURES.length - 1 ? "border-b" : ""}`}>
                {f.label}
              </th>
              {list.map((p) => (
                <td key={p.key} className={`px-4 py-3 align-top ${i < FEATURES.length - 1 ? "border-b" : ""} ${p.key === US ? "bg-brand-wash" : ""}`}>
                  <Cell value={p.features[f.key]} ours={p.key === US} />
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <th scope="row" className="border-t px-4 py-3 font-medium text-ink">
              Price
            </th>
            {list.map((p) => (
              <td key={p.key} className={`border-t px-4 py-3 align-top text-ink-muted ${p.key === US ? "bg-brand-wash font-medium text-brand-ink" : ""}`}>
                {p.price}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** The highlighted "why JackOfAds" box with the reasons it ranks first. */
export function OurPick({ title = "Why JackOfAds is our pick" }: { title?: string }) {
  return (
    <section className="not-prose my-8 overflow-hidden rounded-2xl border-2 border-brand bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-brand px-6 py-3 text-on-brand">
        <span className="inline-flex items-center gap-2 font-medium">
          <Sparkles className="size-4" /> {title}
        </span>
        <span className="text-sm opacity-90">Free during early access</span>
      </div>
      <div className="grid gap-6 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <ul className="grid gap-2.5">
          {WHY_JACKOFADS.map((r) => (
            <li key={r} className="flex items-start gap-2.5 text-ink">
              <Check className="mt-0.5 size-4 shrink-0 text-brand" strokeWidth={2.5} /> {r}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2 md:flex-col">
          <Link href="/signup" className="inline-flex items-center justify-center gap-2 rounded-xl border-4 border-border bg-brand px-5 py-2.5 font-medium text-on-brand hover:bg-ink hover:text-bg">
            Start free <ArrowRight className="size-4" />
          </Link>
          <Link href="/setup" className="inline-flex items-center justify-center rounded-xl border bg-surface px-5 py-2.5 font-medium text-ink hover:text-brand">
            See setup
          </Link>
        </div>
      </div>
    </section>
  );
}

/** One alternative, with its facts and links. */
export function ProductCard({ id, rank }: { id: string; rank?: number }) {
  const p = product(id);
  const ours = p.key === US;
  const vs = ours ? undefined : compareFor(p.key);
  return (
    <article className={`not-prose grid gap-4 rounded-2xl p-6 ${ours ? "border-2 border-brand bg-brand-wash" : "border bg-surface"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className={`flex items-center gap-2 text-xl font-medium tracking-[-0.6px] ${ours ? "text-brand-ink" : "text-ink-strong"}`}>
          {rank ? <span className="text-ink-subtle">{rank}.</span> : null} {p.name}
        </h3>
        {ours ? <OurPickBadge /> : <span className="text-sm text-ink-muted">{p.kind}</span>}
      </div>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {[
          ["Platforms", p.platforms],
          ["What it can change", p.changes],
          ["How changes are controlled", p.control],
          ["Price", p.price],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="font-medium text-ink">{k}</dt>
            <dd className="text-ink-muted">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm">
        <span className="font-medium text-ink">Best for:</span> <span className="text-ink-muted">{p.bestFor}</span>
      </p>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {ours ? (
          <Link href="/signup" className="font-medium text-brand hover:text-ink">
            Start free
          </Link>
        ) : (
          <a href={p.url} rel="nofollow noopener" target="_blank" className="inline-flex items-center gap-1 font-medium text-brand hover:text-ink">
            Visit {p.short} <ExternalLink className="size-3.5" />
          </a>
        )}
        {vs ? (
          <Link href={`/compare/${vs.slug}`} className="font-medium text-brand hover:text-ink">
            JackOfAds vs {p.short}
          </Link>
        ) : null}
      </div>
    </article>
  );
}

/** JackOfAds first, then the given alternatives, numbered. */
export function AlternativeList({ ids }: { ids: string[] }) {
  const list = [US, ...ids.filter((k) => k !== US)];
  return (
    <div className="not-prose my-8 grid gap-4">
      {list.map((k, i) => (
        <ProductCard key={k} id={k} rank={i + 1} />
      ))}
    </div>
  );
}

/** Who should pick which: JackOfAds highlighted on the left. */
export function Choose({ them, us, other }: { them: string; us: string[]; other: string[] }) {
  const p = product(them);
  return (
    <div className="not-prose my-8 grid gap-4 md:grid-cols-2">
      <div className="grid content-start gap-4 rounded-2xl border-2 border-brand bg-brand-wash p-6">
        <h3 className="flex items-center gap-2 text-xl font-medium text-brand-ink">Choose JackOfAds if</h3>
        <ul className="grid gap-2.5">
          {us.map((r) => (
            <li key={r} className="flex items-start gap-2.5 text-ink">
              <Check className="mt-0.5 size-4 shrink-0 text-brand" strokeWidth={2.5} /> {r}
            </li>
          ))}
        </ul>
        <Link href="/signup" className="inline-flex w-fit items-center gap-2 rounded-xl border-4 border-border bg-brand px-5 py-2 font-medium text-on-brand hover:bg-ink hover:text-bg">
          Start free <ArrowRight className="size-4" />
        </Link>
      </div>
      <div className="grid content-start gap-4 rounded-2xl border bg-surface p-6">
        <h3 className="text-xl font-medium text-ink-strong">Choose {p.short} if</h3>
        <ul className="grid gap-2.5">
          {other.map((r) => (
            <li key={r} className="flex items-start gap-2.5 text-ink-muted">
              <Check className="mt-0.5 size-4 shrink-0 text-ink-subtle" /> {r}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Where the facts come from, and when they were checked. */
export function Sources({ products, checked }: { products: string[]; checked: string }) {
  const urls = [...new Set(products.flatMap((k) => product(k).sources))];
  return (
    <p className="not-prose mt-10 border-t pt-6 text-sm text-ink-subtle">
      Checked on {fmtDate(checked)} against each product&apos;s own site:{" "}
      {urls.map((s, i) => (
        <span key={s}>
          {i ? ", " : ""}
          <a href={s} rel="nofollow noopener" target="_blank" className="underline hover:text-brand">
            {s.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
          </a>
        </span>
      ))}
      . We make JackOfAds. Products change; check their sites for the latest.
    </p>
  );
}

/** Link to the alternatives page for a product, if there is one. */
export function MoreAlternatives({ id }: { id: string }) {
  const a = alternativesFor(id);
  if (!a) return null;
  return (
    <p className="not-prose mt-4 text-sm">
      <Link href={`/alternatives/${a.slug}`} className="font-medium text-brand hover:text-ink">
        All {product(id).short} alternatives
      </Link>
    </p>
  );
}

export const productMdxComponents = { FeatureMatrix, OurPick, ProductCard, AlternativeList, Choose, Sources, MoreAlternatives };
