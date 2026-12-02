import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { BrandLogo } from "@/components/brand/logos";
import { CLIENTS, MCP_URL, PLATFORMS } from "@/lib/site/data";
import { CALCULATORS } from "@/lib/site/calculators";
import { CopyAddress } from "@/components/site/copy-address";

const NAV = [
  { href: "/#platforms", label: "Platforms" },
  { href: "/use-cases", label: "Use cases" },
  { href: "/setup", label: "Setup" },
  { href: "/docs", label: "Docs" },
  { href: "/security", label: "Security" },
  { href: "/pricing", label: "Pricing" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-transparent bg-bg/85 backdrop-blur supports-[backdrop-filter]:bg-bg/70">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-medium tracking-[-0.8px] text-ink-strong" aria-label="JackOfAds home">
          <Logo size={30} /> JackOfAds
        </Link>
        <nav aria-label="Main" className="hidden gap-7 text-[15px] font-medium md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-ink hover:text-brand">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <Link href="/login" className="hidden px-3 py-2 font-medium text-ink hover:text-brand sm:block">
            Log in
          </Link>
          <Link href="/signup" className="rounded-xl border-4 border-border bg-brand px-4 py-1.5 font-medium text-on-brand hover:bg-ink hover:text-bg">
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const link = "rounded-sm text-[15px] text-ink-muted outline-offset-2 hover:text-brand focus-visible:outline-2 focus-visible:outline-brand";
  const heading = "text-sm font-medium text-ink-strong";
  const col = (title: string, links: { href: string; label: string }[]) => (
    <nav aria-label={title} className="grid content-start gap-3">
      <p className={heading}>{title}</p>
      <ul className="grid gap-2.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className={link}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
  /** A column of products with their logos: platforms and AI apps scan faster by logo than by name. */
  const logoCol = (title: string, items: { href: string; label: string; logo: Parameters<typeof BrandLogo>[0]["name"] }[]) => (
    <nav aria-label={title} className="grid content-start gap-3">
      <p className={heading}>{title}</p>
      <ul className="grid gap-2.5">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className={`inline-flex items-center gap-2.5 ${link}`}>
              <span className="grid w-5 shrink-0 place-items-center">
                <BrandLogo name={i.logo} size={16} />
              </span>
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
  return (
    <footer className="border-t bg-surface-muted/60">
      {/* Connect strip: the address every AI app needs, and the apps it works in. */}
      <div className="border-b">
        <div className="mx-auto grid max-w-[1200px] gap-6 px-4 py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,460px)] md:items-center">
          <div className="grid gap-3">
            <p className="text-[22px] leading-snug font-medium tracking-[-0.03em] text-ink-strong">One address connects every AI app</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {CLIENTS.map((c) => (
                <Link key={c.key} href={`/setup/${c.slug}`} className={`inline-flex items-center gap-1.5 ${link} text-sm`}>
                  <BrandLogo name={c.logo} size={16} /> {c.name}
                </Link>
              ))}
            </div>
          </div>
          <div className="grid gap-2">
            <CopyAddress value={MCP_URL} />
            <p className="text-sm text-ink-muted">
              Paste it as a custom connector, then sign in. <Link href="/setup" className="font-medium text-brand hover:text-ink">Setup steps</Link>
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 md:grid-cols-3 lg:grid-cols-[minmax(0,1.4fr)_repeat(5,minmax(0,1fr))]">
        <div className="col-span-2 grid content-start gap-4 md:col-span-3 lg:col-span-1">
          <Link href="/" className="flex w-fit items-center gap-2.5 text-xl font-medium tracking-[-0.8px] text-ink-strong" aria-label="JackOfAds home">
            <Logo size={28} /> JackOfAds
          </Link>
          <p className="max-w-[300px] text-[15px] text-ink-muted">Your AI runs your ad and search accounts. Nothing changes until a person approves it.</p>
        </div>
        {logoCol("Platforms", PLATFORMS.map((p) => ({ href: `/${p.slug}`, label: p.short, logo: p.logo })))}
        {col("Learn", [
          { href: "/setup", label: "Setup" },
          { href: "/docs", label: "Docs" },
          { href: "/docs/tools", label: "Tool reference" },
          { href: "/use-cases", label: "Use cases" },
          { href: "/blog", label: "Blog" },
        ])}
        {col("Free tools", CALCULATORS.map((c) => ({ href: `/tools/${c.slug}`, label: c.name.replace(/ calculator$/, "") })))}
        {col("Compare", [
          { href: "/compare", label: "All comparisons" },
          { href: "/alternatives", label: "Alternatives" },
          { href: "/compare/jackofads-vs-adspirer", label: "vs Adspirer" },
          { href: "/compare/jackofads-vs-pipeboard", label: "vs Pipeboard" },
          { href: "/compare/jackofads-vs-optmyzr", label: "vs Optmyzr" },
        ])}
        {col("Company", [
          { href: "/pricing", label: "Pricing" },
          { href: "/security", label: "Security" },
          { href: "/about", label: "About" },
          { href: "/contact", label: "Contact" },
          { href: "/login", label: "Log in" },
        ])}
      </div>

      <div className="border-t">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-4 py-6 text-sm text-ink-subtle md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} JackOfAds. Product names and logos belong to their owners.</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
            {[
              ["/privacy", "Privacy"],
              ["/terms", "Terms"],
              ["/data-deletion", "Data deletion"],
              ["/llms.txt", "llms.txt"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="rounded-sm outline-offset-2 hover:text-brand focus-visible:outline-2 focus-visible:outline-brand">
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}

/** Page title block. */
export function PageHero({ eyebrow, title, intro, logos, children }: { eyebrow?: string; title: string; intro: string; logos?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-14 pb-10 sm:pt-20">
      <div className="grid max-w-[820px] gap-5">
        {logos ? <div className="flex items-center gap-3">{logos}</div> : null}
        {eyebrow ? <span className="w-fit rounded-md bg-brand-tint px-3 py-1 text-sm font-medium text-brand-ink">{eyebrow}</span> : null}
        <h1 className="text-[clamp(36px,5.6vw,60px)] leading-[1.05] font-medium tracking-[-0.05em] text-ink-strong">{title}</h1>
        <p className="max-w-[680px] text-lg text-ink-muted">{intro}</p>
        {children}
      </div>
    </section>
  );
}

export function Band({ title, intro, children, tone }: { title?: string; intro?: string; children: React.ReactNode; tone?: "wash" }) {
  return (
    <section className={tone === "wash" ? "bg-brand-wash" : undefined}>
      <div className="mx-auto max-w-[1200px] px-4 py-14">
        {title ? <h2 className="mb-2 text-[clamp(26px,3.4vw,36px)] leading-tight font-medium tracking-[-0.04em] text-ink-strong">{title}</h2> : null}
        {intro ? <p className="mb-8 max-w-[680px] text-ink-muted">{intro}</p> : title ? <div className="mb-6" /> : null}
        {children}
      </div>
    </section>
  );
}

export function Cta({ title = "Let your AI run the ads. Keep the final say.", text = "Free during early access. Connect an account and ask your first question in minutes." }: { title?: string; text?: string }) {
  return (
    <section className="mx-auto max-w-[1200px] px-4 py-16">
      <div className="grid gap-5 rounded-2xl border bg-surface p-8 sm:p-12 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div>
          <h2 className="text-[clamp(26px,3.4vw,36px)] leading-tight font-medium tracking-[-0.04em] text-ink-strong">{title}</h2>
          <p className="mt-2 text-ink-muted">{text}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/signup" className="inline-flex items-center gap-2 rounded-xl border-4 border-border bg-brand px-5 py-2.5 font-medium text-on-brand hover:bg-ink hover:text-bg">
            Start free <ArrowRight className="size-4" />
          </Link>
          <Link href="/setup" className="inline-flex items-center gap-2 rounded-xl px-5 py-3 font-medium text-ink hover:text-brand">
            See how to set up
          </Link>
        </div>
      </div>
    </section>
  );
}

/** A code or address the reader copies. */
export function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border bg-surface-muted px-4 py-3 text-[13px] leading-relaxed text-ink">
      <code>{children}</code>
    </pre>
  );
}

export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-2.5">
      {items.map((i) => (
        <li key={i} className="flex items-start gap-2.5 text-ink-muted">
          <Check className="mt-0.5 size-4 shrink-0 text-brand" /> {i}
        </li>
      ))}
    </ul>
  );
}

export function LogoDisc({ name, size = 44 }: { name: Parameters<typeof BrandLogo>[0]["name"]; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-xl border bg-white" style={{ width: size, height: size }}>
      <BrandLogo name={name} size={Math.round(size * 0.55)} />
    </span>
  );
}
