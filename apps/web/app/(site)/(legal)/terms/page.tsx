import type { Metadata } from "next";
import { publicInfo } from "@/lib/server-api";
import { Contact, LegalTitle, Section } from "../legal";

// Rendered per request: the contact email and app name come from the server, which is not reachable at build time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Terms of Service · JackOfAds" };

export default async function TermsPage() {
  const info = await publicInfo();
  const name = info.appName;
  return (
    <>
      <LegalTitle title="Terms of Service" updated="2026-12-01" />
      <Section n={1} title="Service scope">
        <p>{name} provides programmatic MCP access and a human-in-the-loop approval interface for authorized advertising, analytics, tag management and search webmaster accounts.</p>
      </Section>
      <Section n={2} title="Account authorization and human approval responsibility">
        <ul>
          <li>You must only connect accounts you own or are expressly authorized to manage.</li>
          <li>
            Changes proposed by AI clients queue for human review unless your workspace owner explicitly enables bounded automation rules. Approving a change submits that operation to the underlying platform API under your authorization,
            and you remain responsible for budgets, bids, targeting and published container versions.
          </li>
          <li>Use of connected platforms remains subject to the Google Ads, Google Analytics, Search Console, Tag Manager, Meta and Microsoft Bing Webmaster terms of service.</li>
        </ul>
      </Section>
      <Section n={3} title="Security and availability">
        <p>Access tokens are audience-bound and rate-limited. Do not share personal API tokens or browser credentials. We may throttle or suspend abusive traffic to protect connected APIs.</p>
        <Contact info={info} />
      </Section>
    </>
  );
}
