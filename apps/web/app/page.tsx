import { Demo } from "./_components/Demo";
import { RotatingWord } from "./_components/RotatingWord";
import s from "./_components/landing.module.css";
import { BrandLogo, type BrandName } from "@/components/brand/logos";
import { PLATFORMS as SITE_PLATFORMS, TOOL_COUNT, toolsFor, type PlatformKey } from "@/lib/site/data";

/** The app (Hono server) lives at the same origin; these paths are served by it. */
const LOGIN = "/login";
// Sign-up page (the server endpoint behind it is not built yet; the page says so).
const SIGNUP = "/signup";

const AGENTS = ["Claude", "ChatGPT", "Cursor", "Claude Code", "Codex"];

/** Display names for the platform row; counts and links come from the real tool catalog. */
const PLATFORM_NAMES: Partial<Record<PlatformKey, string>> = { google_analytics: "Google Analytics 4", google_search_console: "Search Console", google_tag_manager: "Tag Manager" };
const PLATFORMS = [...SITE_PLATFORMS]
  .map((p) => ({ name: PLATFORM_NAMES[p.key] ?? p.name, logo: p.logo, href: `/${p.slug}`, tools: toolsFor(p.key).length }))
  .sort((a, b) => b.tools - a.tools);

const AGENT_CARD_LOGOS: Record<string, BrandName[]> = { Claude: ["claude"], ChatGPT: ["chatgpt"], "Cursor and Claude Code": ["cursor", "claude_code"], Codex: ["codex"] };

/** AI apps shown as a row of logos in the announcement bar. */
const AGENT_LOGOS: BrandName[] = ["claude", "chatgpt", "claude_code", "cursor", "codex"];

const PROBLEMS = [
  { title: "Five dashboards, every day", text: "Google Ads, Meta, Search Console, GA4 and Tag Manager each want their own login, their own reports and their own clicks." },
  { title: "Waste hides in the details", text: "Search terms that never convert, budgets capped by noon, broken tracking. You find them weeks late, after the money is gone." },
  { title: "Your AI can see it, not fix it", text: "ChatGPT can explain what to change. Then you still copy it into each ad platform by hand, one setting at a time." },
];

const AUDIENCES = [
  { title: "In-house marketers", text: "Ask for the weekly report, the wasted spend and the fixes in one message. Approve the changes over coffee." },
  { title: "Agencies", text: "Connect each client's accounts, give your team member or admin roles, and keep one audit log of every change." },
  { title: "Founders", text: "Run your own ads without learning five platforms. Your AI does the clicking; you make the calls." },
  { title: "Automation builders", text: "Rules approve routine changes automatically, within limits you set. Everything else still waits for a person." },
];

const FEATURES = [
  { title: "Reports in plain words", text: "Campaign, keyword, search term, audience and asset performance, plus any custom Google Ads query.", icon: "chart" },
  { title: "Build and change campaigns", text: "Search, Performance Max, Shopping, Demand Gen and Meta campaigns, ads, keywords, budgets and bids.", icon: "build" },
  { title: "Stop wasted spend", text: "Find search terms and placements that spend without converting, and queue the negatives in one step.", icon: "shield" },
  { title: "SEO next to your ads", text: "Search Console and Bing show where you already rank, so you stop paying for clicks you would get free.", icon: "search" },
  { title: "Tracking that works", text: "Check GA4 key events and Tag Manager tags, and find conversions your ads are not counting.", icon: "target" },
  { title: "One audit log", text: "Who asked for each change, which agent sent it, who approved it and what Google or Meta replied.", icon: "list" },
];

const SAFETY = [
  ["Approval queue", "Every change to an ad account is held until a person approves it in the browser. An AI agent cannot approve its own changes."],
  ["Automation rules", "Pre-approve exact, low-risk changes, such as pausing a keyword, within daily limits you choose."],
  ["Read-only connections", "Connect an account read-only and your AI can analyse it, but no change tool is even shown to it."],
  ["No stored ad data", "Reports are fetched live and not kept. Platform tokens are encrypted, and you can revoke them any time."],
];

const FAQ = [
  ["What is an MCP server?", "MCP (Model Context Protocol) is how AI apps like Claude and ChatGPT connect to outside tools. You add JackOfAds once in your AI app's connector settings, and it can then read and manage your connected ad accounts."],
  ["Can the AI spend my money without asking?", "No. Every change waits in your approval queue until a person approves it. The only exception is an automation rule you created yourself, and it only covers the exact kind of change and limits you set."],
  ["Which AI apps work with JackOfAds?", "Any app that supports remote MCP servers: Claude (web, desktop and Claude Code), ChatGPT, Cursor, Codex and others. You sign in with OAuth; no API keys to copy."],
  ["Which ad platforms are supported?", `Google Ads, Meta Ads, Google Search Console, Google Analytics 4, Google Tag Manager and Bing Webmaster Tools, with ${TOOL_COUNT} tools across them.`],
  ["Do you store my ad data?", "No. Reports are read live from each platform and returned to your AI app. We store your account connections (encrypted), approvals and the audit log."],
  ["Can my team use it?", "Yes. A workspace has owners, admins and members, and the audit log shows who requested and who approved each change."],
];

export default function Home() {
  return (
    <main>
      <div className={s.announce}>
        <span className={s.newPill}>New</span>
        <span>MCP server: let</span>
        <span className={s.logoRow} aria-label="Claude, ChatGPT, Claude Code, Cursor and Codex">
          {AGENT_LOGOS.map((l) => (
            <span key={l} className={s.logoDisc}>
              <BrandLogo name={l} size={14} />
            </span>
          ))}
        </span>
        <span>or any AI agent run your ads</span>
        <a href="#how" className={s.announceLink}>
          See how it works
        </a>
      </div>

      <header className={`container ${s.header}`}>
        <a href="/" className={s.logo} aria-label="JackOfAds home">
          <Logo />
          <span>JackOfAds</span>
        </a>
        <nav className={s.nav} aria-label="Main">
          <a href="#platforms">Platforms</a>
          <a href="/use-cases">Use cases</a>
          <a href="/setup">Setup</a>
          <a href="/docs">Docs</a>
          <a href="/security">Security</a>
          <a href="/pricing">Pricing</a>
        </nav>
        <div className={s.headerCta}>
          <a href={LOGIN} className={`btn-ghost ${s.login}`}>
            Log in
          </a>
          <a href={SIGNUP} className={`btn glossy ${s.small}`}>
            Start free
          </a>
        </div>
      </header>

      <section className={s.hero}>
        <div className={`container ${s.heroText}`}>
          <div className="cb top" style={{ top: 0 }} />
          <h1 className="h1">
            Your Ad Accounts.
            <br />
            Managed by <RotatingWord words={AGENTS} />
          </h1>
          <p className={`lead ${s.heroLead}`}>
            Connect Google Ads, Meta, Search Console and more once. Ask your AI for reports, fixes and new campaigns. Nothing changes until you approve it.
          </p>
          <div className="cb bottom" style={{ bottom: 0 }} />
        </div>
        <div className={s.heroCta}>
          <a href={SIGNUP} className="btn glossy">
            Connect your accounts <Arrow />
          </a>
          <span className={s.check}>
            <Check /> No credit card
          </span>
        </div>
        <div className="container" id="how">
          <Demo />
        </div>
        <div className={`container ${s.platformRow}`} id="platforms">
          <p className="h4">
            Six platforms,
            <br />
            one connection
          </p>
          <ul className={s.platforms} aria-label="Supported platforms">
            {PLATFORMS.map((p) => (
              <li key={p.name}>
                <a href={p.href}>
                  <BrandLogo name={p.logo} size={26} />
                  <span>
                    <span className={s.platformName}>{p.name}</span>
                    <span className="caption">{p.tools} tools</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`container sec`}>
        <div className="sec-head">
          <h2 className="h2">Running ads by hand eats your week</h2>
          <p className="lead">Every platform you advertise on wants attention every day. Missing a day costs money you never see again.</p>
        </div>
        <div className={s.grid3}>
          {PROBLEMS.map((p, i) => (
            <div key={p.title} className={s.problem}>
              <span className={s.problemNum} aria-hidden="true">
                <ProblemIcon i={i} />
              </span>
              <h3 className="h3">{p.title}</h3>
              <p className="txt">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={`container sec ${s.tight}`}>
        <div className="sec-head">
          <h2 className="h2">Who is JackOfAds for?</h2>
          <p className="lead">Anyone who spends on ads and already talks to an AI every day.</p>
        </div>
        <div className={s.grid2}>
          {AUDIENCES.map((a) => (
            <div key={a.title} className="card">
              <span className="badge">{a.title}</span>
              <p className={`txt ${s.cardText}`}>{a.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={s.agentsBand} id="agents">
        <div className="cb top" />
        <div className="container sec">
          <div className="sec-head">
            <h2 className="h2">Works in the AI app you already use</h2>
            <p className="lead">Add JackOfAds as a connector once. Then just ask, in your own words.</p>
          </div>
          <div className={s.grid3}>
            {(
              [
              ["Claude", "“Find the 10 keywords with the worst cost per conversion this month and lower their bids by 20%.”"],
              ["ChatGPT", "“Compare Meta and Google spend for last week and tell me where each dollar converted best.”"],
              ["Cursor and Claude Code", "“Check that every landing page in our ads still returns 200 and has the GA4 tag.”"],
              ["Codex", "“Build a Search campaign for our new pricing page with 3 ad groups and a $30 daily budget.”"],
              ["Any MCP client", "Remote MCP with OAuth sign-in. No API keys to paste, no code to host."],
              ["Automation rules", "Let routine changes apply on their own within your limits, while everything else waits."],
              ] as const
            ).map(([who, prompt]) => (
              <div key={who} className={`card ${s.agentCard}`}>
                <p className={`h4 ${s.agentName}`}>
                  {AGENT_CARD_LOGOS[who]?.map((l) => <BrandLogo key={l} name={l} size={22} />)}
                  {who}
                </p>
                <p className={s.prompt}>{prompt}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="cb bottom" />
      </section>

      <section className="container sec">
        <div className="sec-head">
          <h2 className="h2">Everything your ads need, in one place</h2>
          <p className="lead">{TOOL_COUNT} tools across six platforms, each one checked before it runs.</p>
        </div>
        <div className={s.grid3}>
          {FEATURES.map((f) => (
            <div key={f.title} className="card">
              <span className="icon-tile">
                <FeatureIcon name={f.icon} />
              </span>
              <h3 className={`h3 ${s.featureTitle}`}>{f.title}</h3>
              <p className="txt">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={`container sec ${s.tight}`} id="safety">
        <div className={s.safety}>
          <div className={s.safetyText}>
            <span className="badge">Built for real budgets</span>
            <h2 className="h2">Nothing changes until you approve it</h2>
            <p className="lead">Your AI proposes. You decide. Every change is checked, queued, approved by a person and logged.</p>
            <a href={SIGNUP} className="btn glossy">
              Try it free <Arrow />
            </a>
          </div>
          <ul className={s.safetyList}>
            {SAFETY.map(([t, d]) => (
              <li key={t}>
                <Check />
                <div>
                  <p className="h4">{t}</p>
                  <p className="txt">{d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container sec" id="pricing">
        <div className="sec-head">
          <h2 className="h2">One plan. Everything included.</h2>
          <p className="lead">Every platform, every tool and the full approval workflow. No per-tool limits.</p>
        </div>
        <div className={s.price}>
          <div className={s.priceMain}>
            <span className="badge">Early access</span>
            <p className={s.priceNum}>
              $0 <span>while in early access</span>
            </p>
            <p className="txt">We will announce pricing before early access ends, and give you notice before anything is charged.</p>
            <a href={SIGNUP} className="btn glossy">
              Start free <Arrow />
            </a>
          </div>
          <ul className={s.priceList}>
            {["All 6 platforms", `${TOOL_COUNT} tools`, "Unlimited approvals", "Automation rules", "Team members and roles", "Full audit log", "Read-only connections", "Email support"].map((x) => (
              <li key={x}>
                <Check /> {x}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`container sec ${s.tight}`}>
        <div className="sec-head">
          <h2 className="h2">Frequently asked questions</h2>
        </div>
        <div className={s.faq}>
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p className="txt">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={`container ${s.final}`}>
        <div className="cb top" style={{ top: 0 }} />
        <h2 className="h2">Let your AI run the ads. Keep the final say.</h2>
        <a href={SIGNUP} className="btn glossy">
          Connect your accounts <Arrow />
        </a>
        <div className="cb bottom" style={{ bottom: 0 }} />
      </section>

      <footer className={`container ${s.footer}`}>
        <div className={s.footBrand}>
          <a href="/" className={s.logo}>
            <Logo />
            <span>JackOfAds</span>
          </a>
          <p className="caption">AI ad management with human approval.</p>
        </div>
        <nav className={s.footNav} aria-label="Footer">
          <div>
            <p className="h4">Product</p>
            <a href="#platforms">Platforms</a>
            <a href="/pricing">Pricing</a>
            <a href="/security">Security</a>
            <a href="/compare">Compare</a>
          </div>
          <div>
            <p className="h4">Resources</p>
            <a href="/setup">Setup</a>
            <a href="/docs">Docs</a>
            <a href="/docs">Setup guides</a>
            <a href="/use-cases">Use cases</a>
            <a href="/blog">Blog</a>
            <a href="/calculators">Free calculators</a>
          </div>
          <div>
            <p className="h4">Company</p>
            <a href="/about">About</a>
            <a href="/contact">Contact</a>
          </div>
          <div>
            <p className="h4">Legal</p>
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
            <a href="/data-deletion">Data deletion</a>
          </div>
          <div>
            <p className="h4">Account</p>
            <a href={LOGIN}>Log in</a>
            <a href={SIGNUP}>Start free</a>
          </div>
        </nav>
        <p className={`caption ${s.copy}`}>© {new Date().getFullYear()} JackOfAds</p>
      </footer>
    </main>
  );
}

function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <rect x="0" y="4" width="28" height="28" rx="8" fill="var(--brand-tint)" />
      <rect x="5" y="1" width="28" height="28" rx="8" fill="var(--brand)" />
      <path d="M22 8v10.5a4.5 4.5 0 0 1-9 0" fill="none" stroke="var(--on-brand)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function ProblemIcon({ i }: { i: number }) {
  const paths = ["M4 5h16v14H4zM4 9h16M9 9v10", "M12 3v4M12 17v4M3 12h4M17 12h4M12 12l3-3", "M5 7h14M5 12h9M5 17h5M17 15l4 4M21 15l-4 4"];
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[i] ?? paths[0]} />
    </svg>
  );
}

function FeatureIcon({ name }: { name: string }) {
  const d: Record<string, string> = {
    chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    build: "M14 7l3 3M4 20l9.5-9.5M17 4l3 3-3 3-3-3z",
    shield: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9 12l2 2 4-4",
    search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5",
    target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01",
    list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  };
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d[name] ?? d.chart} />
    </svg>
  );
}
