import type { AppConfig } from "../config";
import { esc, page } from "./html";

const footer = () =>
  `<hr><p class="muted"><a href="/">Home</a> · <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms of Service</a> · <a href="/data-deletion">Data Deletion</a></p>`;

const contactLine = (cfg: Pick<AppConfig, "supportEmail">) =>
  cfg.supportEmail
    ? `<p>Contact: <a href="mailto:${esc(cfg.supportEmail)}">${esc(cfg.supportEmail)}</a></p>`
    : `<p class="muted">Configure <code>SUPPORT_EMAIL</code> in server environment settings to publish a support email address here.</p>`;

export function renderHomePage(cfg: Pick<AppConfig, "appName" | "resource">, signedIn: boolean, nav: string): string {
  const name = cfg.appName ?? "JackOfAds";
  const body = `<div class="card">
<p><strong>${esc(name)}</strong> is a multi-platform advertising and web analytics MCP server connecting AI assistants (Claude, ChatGPT, Cursor) to your authorized accounts across Google Ads, Meta Ads, Google Search Console, Google Analytics 4, Google Tag Manager, and Bing Webmaster Tools.</p>
<p>MCP endpoint: <code>${esc(cfg.resource)}</code></p>
${signedIn ? "" : `<p><a href="/login">Sign in to manage connections and approvals</a></p>`}
</div>
<h2>How your data is protected</h2>
<div class="card"><ul>
<li><strong>On-demand only:</strong> advertising metrics, search queries, analytics reports, GTM containers, and lead records are fetched live from official platform APIs and never stored on our servers.</li>
<li><strong>Human approval required for changes:</strong> write actions never execute automatically from chat—changes wait for a signed-in workspace owner or admin on the Approvals page (unless explicitly permitted by owner-configured workspace rules).</li>
<li><strong>Encrypted credentials:</strong> OAuth tokens are encrypted at rest with AES-256-GCM and scoped per platform so you can disconnect or revoke any product independently.</li>
</ul></div>
${footer()}`;
  return page(name, body, nav);
}

export function renderPrivacyPage(cfg: Pick<AppConfig, "appName" | "supportEmail">, nav: string): string {
  const name = cfg.appName ?? "JackOfAds";
  const body = `<p class="muted">Last updated: 2026-12-01</p>
<div class="card"><h2>1. Overview</h2>
<p>${esc(name)} acts solely as an authorized proxy and approval gateway between your chosen MCP client and the official advertising/analytics APIs you explicitly connect (Google Ads, Google Search Console, Google Analytics 4, Google Tag Manager, Meta Marketing API, and Bing Webmaster Tools).</p></div>

<div class="card"><h2>2. Data we access and zero API-payload retention</h2>
<ul>
<li><strong>No storage of advertising or analytics data:</strong> campaign structures, performance metrics, search terms, Search Console queries, GA4 reports, GTM workspace contents, and lead records are fetched directly on demand and returned to your session. They are never persisted in our database or logs.</li>
<li><strong>Account &amp; credential metadata stored:</strong> workspace name, user email and role, encrypted OAuth credentials (<code>AES-256-GCM</code>), connected account identifiers/display names/currency/time zone, cross-account links, pending/completed approval change-sets, and 30-day redacted execution metadata (tool name, platform, outcome, duration, request ID, and token-redacted error summaries).</li>
</ul></div>

<div class="card"><h2>3. Google API Services User Data Policy (Limited Use)</h2>
<p>${esc(name)}'s use and transfer to any other app of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements:</p>
<ul>
<li>Google data is used strictly to provide the user-facing reporting, diagnostics, and approval-gated account management features initiated by the workspace user.</li>
<li>We never sell Google user data, never use it for third-party advertising targeting, and never use it to train generalized AI or machine-learning models.</li>
</ul></div>

<div class="card"><h2>4. Meta &amp; Bing Webmaster data</h2>
<p>Meta access tokens and Bing Webmaster refresh tokens are stored AES-256-GCM encrypted and isolated per workspace. When disconnected, Meta permissions are revoked via Graph API (<code>DELETE /me/permissions</code>) and stored credentials and connected account records are wiped immediately. See <a href="/data-deletion">Data Deletion</a> for self-service and Meta callback instructions.</p></div>

<div class="card"><h2>5. Revocation, deletion &amp; contact</h2>
<p>Workspace owners and admins can disconnect and revoke any platform connection at any time on the <a href="/connections">Connections</a> page or follow the <a href="/data-deletion">Data Deletion</a> instructions.</p>
${contactLine(cfg)}</div>
${footer()}`;
  return page(`${name} — Privacy Policy`, body, nav);
}

export function renderTermsPage(cfg: Pick<AppConfig, "appName" | "supportEmail">, nav: string): string {
  const name = cfg.appName ?? "JackOfAds";
  const body = `<p class="muted">Last updated: 2026-12-01</p>
<div class="card"><h2>1. Service scope</h2>
<p>${esc(name)} provides programmatic MCP access and a human-in-the-loop approval interface for authorized advertising, analytics, tag management, and search webmaster accounts.</p></div>

<div class="card"><h2>2. Account authorization &amp; human approval responsibility</h2>
<ul>
<li>You must only connect accounts you own or are expressly authorized to manage.</li>
<li>Changes proposed by AI clients queue for human review unless your workspace owner explicitly enables bounded automation rules. Approving a change submits that operation to the underlying platform API under your authorization, and you remain responsible for budgets, bids, targeting, and published container versions.</li>
<li>Use of connected platforms remains subject to Google Ads, Google Analytics, Search Console, Tag Manager, Meta, and Microsoft Bing Webmaster Terms of Service.</li>
</ul></div>

<div class="card"><h2>3. Security &amp; availability</h2>
<p>Access tokens are audience-bound and rate-limited. Do not share personal API tokens or browser credentials. We may throttle or suspend abusive traffic to protect connected APIs.</p>
${contactLine(cfg)}</div>
${footer()}`;
  return page(`${name} — Terms of Service`, body, nav);
}

export function renderDataDeletionPage(
  cfg: Pick<AppConfig, "appName" | "supportEmail" | "issuer">,
  nav: string,
  status?: { code: string; completedAt: string | null },
): string {
  const name = cfg.appName ?? "JackOfAds";
  const statusBanner = status
    ? status.completedAt
      ? `<p class="msg"><strong>Status: Completed.</strong> Confirmation code <code>${esc(status.code)}</code> was processed at <code>${esc(status.completedAt)}</code>. Encrypted Meta credentials and connected Meta account records have been revoked and removed.</p>`
      : `<p class="msg">Confirmation code <code>${esc(status.code)}</code> has no active remaining Meta data on file (either completed earlier or already disconnected).</p>`
    : "";
  const body = `${statusBanner}
<div class="card"><h2>How to delete your connected data from ${esc(name)}</h2>
<ol>
<li><strong>Inside ${esc(name)}:</strong> Sign in, open <a href="/connections">Connections</a>, and click <strong>Disconnect and revoke</strong> on any connected platform. We immediately revoke tokens (for Google and Meta) and delete stored encrypted credentials and connected account records.</li>
<li><strong>At Meta (Facebook):</strong> Open Facebook Settings &rarr; Security and Login &rarr; Business Integrations, remove ${esc(name)}, and click Remove. Meta automatically notifies our callback endpoint at <code>${esc(cfg.issuer)}/data-deletion</code>.</li>
<li><strong>At Google:</strong> Visit <a href="https://myaccount.google.com/permissions">Google Account Permissions</a> and remove access for ${esc(name)}.</li>
<li><strong>At Bing Webmaster Tools:</strong> Remove the authorized app under Bing Webmaster Tools &rarr; Settings &rarr; API Access (Bing provides no programmatic revoke endpoint).</li>
<li><strong>Full workspace deletion:</strong> To delete workspace users, audit logs, or execution history earlier than the 30-day automatic retention window, contact us below.</li>
</ol>
${contactLine(cfg)}</div>
${footer()}`;
  return page(`${name} — Data Deletion`, body, nav);
}
