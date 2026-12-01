import type { Metadata } from "next";
import { publicInfo } from "@/lib/server-api";
import { Contact, LegalTitle, Section } from "../legal";

// Rendered per request: the contact email and app name come from the server, which is not reachable at build time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Privacy Policy · JackOfAds" };

export default async function PrivacyPage() {
  const info = await publicInfo();
  const name = info.appName;
  return (
    <>
      <LegalTitle title="Privacy Policy" updated="2026-12-01" />
      <Section n={1} title="Overview">
        <p>
          {name} acts solely as an authorized proxy and approval gateway between your chosen MCP client and the official advertising and analytics APIs you explicitly connect (Google Ads, Google Search Console, Google Analytics 4, Google Tag
          Manager, Meta Marketing API and Bing Webmaster Tools).
        </p>
      </Section>
      <Section n={2} title="Data we access, and no retention of API data">
        <ul>
          <li>
            <strong>No storage of advertising or analytics data:</strong> campaign structures, performance metrics, search terms, Search Console queries, GA4 reports, Tag Manager workspace contents and lead records are fetched directly on
            demand and returned to your session. They are never persisted in our database or logs.
          </li>
          <li>
            <strong>Account and credential metadata stored:</strong> workspace name, user email and role, encrypted OAuth credentials (<code>AES-256-GCM</code>), connected account identifiers, display names, currency and time zone,
            cross-account links, pending and completed approval change sets, and 30-day redacted execution metadata (tool name, platform, outcome, duration, request ID and token-redacted error summaries).
          </li>
        </ul>
      </Section>
      <Section n={3} title="Google API Services User Data Policy (Limited Use)">
        <p>
          {name}&apos;s use and transfer to any other app of information received from Google APIs adheres to the{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements:
        </p>
        <ul>
          <li>Google data is used strictly to provide the user-facing reporting, diagnostics and approval-gated account management features initiated by the workspace user.</li>
          <li>We never sell Google user data, never use it for third-party advertising targeting, and never use it to train generalized AI or machine-learning models.</li>
        </ul>
      </Section>
      <Section n={4} title="Meta and Bing Webmaster data">
        <p>
          Meta access tokens and Bing Webmaster refresh tokens are stored AES-256-GCM encrypted and isolated per workspace. When disconnected, Meta permissions are revoked through the Graph API (<code>DELETE /me/permissions</code>) and
          stored credentials and connected account records are deleted immediately. See <a href="/data-deletion">Data Deletion</a> for self-service and Meta callback instructions.
        </p>
      </Section>
      <Section n={5} title="Revocation, deletion and contact">
        <p>
          Workspace owners and admins can disconnect and revoke any platform connection at any time on the <a href="/dashboard/connections">Connections</a> page, or follow the <a href="/data-deletion">Data Deletion</a> instructions.
        </p>
        <Contact info={info} />
      </Section>
    </>
  );
}
