# API Setup & App Approval Guide

This guide covers every configuration value, Google Cloud API, OAuth consent/scope justification, Meta App Review package, and Bing Webmaster Tools OAuth setup needed to run **JackOfAds (`ads-mcp`)** in production and submit it for external approval.

---

## 1. Server & Public Compliance URLs (Prerequisite for All Reviews)

Before submitting to Google, Meta, or Bing, deploy this server on a verified HTTPS origin (`PUBLIC_URL=https://ads.yourdomain.com`) with Postgres (`DATABASE_URL`), a fresh encryption keyring (`ADS_MCP_KEYS`), and brand/contact metadata:

```env
NODE_ENV=production
PORT=8787
PUBLIC_URL=https://ads.yourdomain.com
APP_NAME=JackOfAds
SUPPORT_EMAIL=privacy@yourdomain.com
TRUST_PROXY=1
ALLOWED_ORIGINS=https://claude.ai,https://chatgpt.com
DATABASE_URL=postgres://user:pass@host:5432/ads_mcp
ADS_MCP_KEYS=1:<output of `openssl rand -base64 32`>
RATE_LIMIT_STORE=db
```

Run database migrations and create your owner account:

```bash
npm run db:migrate
npm run tenant:create
```

The server automatically serves these unauthenticated reviewer URLs (implemented in `src/web/routes.ts` and `src/web/compliance.ts`):

| Purpose | URL | Notes |
|---|---|---|
| Homepage / App Landing Page | `${PUBLIC_URL}/` | Describes JackOfAds, MCP endpoint, zero API-data storage, and human approval gate; links to Privacy, Terms, and Data Deletion |
| Privacy Policy | `${PUBLIC_URL}/privacy` | Includes zero-storage policy, AES-256-GCM encryption, and Google API Services User Data Policy (Limited Use) statement |
| Terms of Service | `${PUBLIC_URL}/terms` | Service scope, authorized account usage, and human-approval responsibility |
| Data Deletion Instructions & Callback | `${PUBLIC_URL}/data-deletion` | `GET` renders step-by-step instructions (and `?code=` status check); `POST` handles Meta's `signed_request` Data Deletion Callback |

---

## 2. Registered OAuth Redirect URIs (All 6 Platforms)

Every callback URL comes from `CONNECT_SLUGS` in `src/auth/platform-oauth.ts`:

| Platform | Env Credential Pair | Authorized Redirect URI |
|---|---|---|
| Google Ads | `GOOGLE_OAUTH_CLIENT_ID` / `SECRET` | `${PUBLIC_URL}/connect/google/callback` |
| Google Search Console | `GOOGLE_OAUTH_CLIENT_ID` / `SECRET` | `${PUBLIC_URL}/connect/gsc/callback` |
| Google Analytics 4 | `GOOGLE_OAUTH_CLIENT_ID` / `SECRET` | `${PUBLIC_URL}/connect/ga4/callback` |
| Google Tag Manager | `GOOGLE_OAUTH_CLIENT_ID` / `SECRET` | `${PUBLIC_URL}/connect/gtm/callback` |
| Meta Ads | `META_APP_ID` / `META_APP_SECRET` | `${PUBLIC_URL}/connect/meta/callback` |
| Bing Webmaster Tools | `BING_OAUTH_CLIENT_ID` / `BING_OAUTH_CLIENT_SECRET` | `${PUBLIC_URL}/connect/bing/callback` |

---

## 3. Google Cloud Setup & Approvals (Google Ads + GSC + GA4 + GTM + YouTube)

All four Google OAuth connections share one Google Cloud Web OAuth Client (`GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`), while remaining **separate per-product grants** with `access_type=offline` and `prompt=consent` (never `include_granted_scopes`), so users can connect or disconnect any product independently.

### 3.1 Enable APIs in Google Cloud Console

Enable these 6 APIs in **APIs & Services → Library**:

1. **Google Ads API** (`googleads.googleapis.com`)
2. **Google Search Console API** (`searchconsole.googleapis.com`)
3. **Google Analytics Admin API** (`analyticsadmin.googleapis.com`)
4. **Google Analytics Data API** (`analyticsdata.googleapis.com`)
5. **Tag Manager API** (`tagmanager.googleapis.com`)
6. **YouTube Data API v3** (`youtube.googleapis.com`) — used by `validate_video`

Create:
- **OAuth 2.0 Client ID** (Application type: **Web application**) and add all **4 Google redirect URIs** from Section 2 (`google`, `gsc`, `ga4`, `gtm`).
- **API Key** restricted to **YouTube Data API v3** only → set `YOUTUBE_API_KEY`.
- Set `GOOGLE_ADS_API_VERSION=v26` (must be an active non-sunset version; `src/config.ts` refuses to start without it when Google OAuth is enabled).

### 3.2 Google OAuth Consent Screen & Verification (`External` / `In Production`)

Set:
- **App name**: `JackOfAds` (matches `APP_NAME`)
- **App home page**: `${PUBLIC_URL}/`
- **Privacy policy link**: `${PUBLIC_URL}/privacy`
- **Terms of service link**: `${PUBLIC_URL}/terms`
- **Authorized domain**: `yourdomain.com` (verify ownership in Google Search Console)
- **User support & Developer contact email**: matches `SUPPORT_EMAIL`

Add these **Data Access / OAuth Scopes** (`src/auth/platform-oauth.ts` & `src/platforms/gapi/scopes.ts`) along with reviewer justifications:

| Scope | Connection / Access | Copy-Paste Reviewer Justification |
|---|---|---|
| `https://www.googleapis.com/auth/adwords` | Google Ads (`read` & `write`) | Allows workspace owners/admins to connect their Google Ads accounts so JackOfAds can fetch live campaign, ad group, keyword, asset, and performance reports via GAQL, and submit user-approved campaign/budget/keyword changes after explicit web-browser approval. No ad data is persisted on our servers. |
| `https://www.googleapis.com/auth/webmasters.readonly` | Search Console (`read`) | Reads Search Console site verification status, search analytics queries/pages/trends, URL inspection diagnostics, and sitemap lists on demand for organic SEO reporting and cross-platform paid/organic overlap analysis. |
| `https://www.googleapis.com/auth/webmasters` | Search Console (`write`) | Used only when the workspace owner explicitly selects "allow changes" on Search Console to add/remove sites or submit/remove sitemaps after human browser approval. |
| `https://www.googleapis.com/auth/analytics.readonly` | GA4 (`read`) | Lists GA4 properties and data streams, reads property metadata, attribution settings, Google Ads links, change history, and runs on-demand GA4 Data API reports (standard, pivot, funnel, realtime) for attribution and landing-page audits. |
| `https://www.googleapis.com/auth/analytics.edit` | GA4 (`write`) | Used only when the workspace owner explicitly selects "allow changes" on GA4 to create/remove key events, custom dimensions, or audiences after human browser approval. (`analytics.readonly` is also requested alongside `analytics.edit` because GA4 `runReport`/`getMetadata` require read scope.) |
| `https://www.googleapis.com/auth/tagmanager.readonly` | Tag Manager (`read`) | Reads Tag Manager containers, live container versions, tags, triggers, variables, and workspace status to run deterministic tracking configuration audits (`audit_gtm_container`, `audit_tracking_setup`). |
| `https://www.googleapis.com/auth/tagmanager.edit.containers` | Tag Manager (`write`) | Used only when the owner chooses "allow changes" on GTM to create or update draft tags and triggers inside our managed workspace after human browser approval. |
| `https://www.googleapis.com/auth/tagmanager.edit.containerversions` | Tag Manager (`write`) | Creates a container version from the reviewed draft workspace after human browser approval. |
| `https://www.googleapis.com/auth/tagmanager.publish` | Tag Manager (`write`) | Publishes a human-approved container version live to the customer's site (always treated as `destructive` risk tier with live version diff shown before approval). |

*(Note: `openid` and `email` are also included automatically to display the connected Google account email on the Connections page.)*

### 3.3 Google OAuth Demo Video Checklist (Unlisted YouTube Link for Reviewers)

Record one clear 2–4 minute screen recording showing **in English with Client ID visible in the browser URL bar**:
1. Signing in at `${PUBLIC_URL}/connections` and clicking **Connect Google Ads** / **Search Console** / **GA4** / **Tag Manager**.
2. Google's OAuth consent screen clearly showing the **App name**, **Client ID in the URL**, and requested **scopes**.
3. Redirect back to `/connections` displaying the discovered accounts/sites/properties/containers.
4. Running a read tool in an MCP client (showing live report data returned) and triggering a write proposal (showing it queues as `pending_approval` without modifying anything).
5. Opening `${PUBLIC_URL}/approvals`, inspecting the before/after diff table, and approving or rejecting (or clicking **Disconnect and revoke** on `/connections`).

### 3.4 Google Ads API Access Approval (Cloud Project Access Level)

Developer tokens were sunset on `2026-09-09`; API access levels (**Explorer**, **Basic**, **Standard**) attach directly to the Google Cloud project owning `GOOGLE_OAUTH_CLIENT_ID` (projects without approval get Test access and receive `CLOUD_PROJECT_NOT_APPROVED_FOR_PRODUCTION` against production accounts).

When applying for Google Ads API **Basic** (or **Standard**) access on your Cloud project:
- **Tool architecture summary**: JackOfAds (`ads-mcp`) is an authenticated, multi-tenant MCP gateway and human approval portal. Every write tool runs a read-only `plan()` snapshot, stores an idempotent pending request, and requires CSRF-protected human approval in a browser (`/approvals`) before executing one atomic `mutate` call; drift re-checks abort execution if live state changed.
- **Data storage policy**: Advertising data (campaigns, keywords, search terms, performance metrics) is fetched on demand via GAQL and never stored in Postgres (`src/db/schema.ts`). Only encrypted OAuth refresh tokens (`AES-256-GCM`), connected customer IDs, currency/time zone units, and 30-day redacted execution metadata are retained.
- **Compliance note**: Never auto-apply mutations from AI chat text (`approval_required` is enforced server-side).

---

## 4. Meta Ads Setup & App Review (`meta_ads`)

Register a **Business** type app in **Meta for Developers**.

### 4.1 Meta App Basic & Facebook Login Settings

- **App ID / App Secret** → `META_APP_ID` / `META_APP_SECRET`
- **Graph API Version** → `META_API_VERSION=v27.0` (must match `vX.Y` in `.env` / `src/config.ts`)
- **App Domains**: `yourdomain.com`
- **Privacy Policy URL**: `${PUBLIC_URL}/privacy`
- **Terms of Service URL**: `${PUBLIC_URL}/terms`
- **User Data Deletion**: Data Deletion Callback URL → `${PUBLIC_URL}/data-deletion`
  - Verify on your live instance: `POST ${PUBLIC_URL}/data-deletion` verifies `signed_request` via `META_APP_SECRET`, revokes active `meta_ads` connections for that `user_id`, deletes connected Meta ad account rows, and returns `{ "url": "${PUBLIC_URL}/data-deletion?code=...", "confirmation_code": "..." }`.
- **Facebook Login for Business → Valid OAuth Redirect URIs**:
  - `${PUBLIC_URL}/connect/meta/callback`

### 4.2 Meta Business Verification & App Review Permissions

Complete **Business Verification** in Meta Business Settings first, then submit **App Review (Advanced Access)** for all 9 permissions requested by `META_SCOPES` (`src/auth/platform-oauth.ts`):

| Permission | Needed For | Copy-Paste App Review Justification |
|---|---|---|
| `ads_read` | All Meta read & analytics tools | Reads ad account metadata, campaigns, ad sets, ads, delivery insights, creative fatigue diagnostics, and wasted-spend reports on demand for the authenticated advertiser. |
| `ads_management` | Meta write connections | Creates, pauses, resumes, duplicates, and updates Meta campaigns, ad sets, ads, budgets, and Dynamic Creative ads strictly after a signed-in human approves the change on `/approvals`. |
| `business_management` | Business Portfolio / ad account discovery | Lists authorized ad accounts under the user's Business Portfolio (`me/adaccounts`) and links assets accurately within workspace tenants. |
| `pages_show_list` | `list_meta_pages` | Lists Facebook Pages the advertiser manages so they can select a valid Page ID when proposing ad creative/campaign changes. |
| `pages_read_engagement` | `list_meta_pages` / engagement & lead context | Reads Page context and engagement metrics needed alongside ad performance reporting and asset validation. |
| `pages_manage_ads` | `add_meta_ad`, `create_meta_*_campaign` | Required when promoting a managed Facebook Page (`promote_pages`) inside newly proposed ad creatives/campaigns after human approval. |
| `catalog_management` | 16 Meta catalog tools (`list_meta_catalogs`, `create_meta_catalog_campaign`, `get_meta_product_performance`, etc.) | Lists Commerce Manager product catalogs and product sets, analyzes catalog funnel/product performance and waste, and proposes catalog campaign/ad set/ad changes for human approval. |
| `instagram_basic` | `list_meta_instagram_accounts` | Lists connected Instagram Business accounts linked to the advertiser's Pages for placement/creative setup in proposed ads. |
| `leads_retrieval` | `list_meta_lead_forms`, `get_meta_lead_form_submissions` | Reads Instant Form metadata and lead form submissions on demand when requested by the authorized advertiser (never persisted on our servers). |

---

## 5. Microsoft Bing Webmaster Tools OAuth Setup (`bing_webmaster`)

1. Sign in to [Bing Webmaster Tools](https://www.bing.com/webmasters) as a verified owner.
2. Go to **Settings → API Access → OAuth Client** and register a new OAuth client:
   - **App Name**: `JackOfAds`
   - **Redirect URI**: `${PUBLIC_URL}/connect/bing/callback`
   - **Homepage / Privacy URLs**: `${PUBLIC_URL}/` and `${PUBLIC_URL}/privacy`
3. Save **Client ID** and **Client Secret** → `BING_OAUTH_CLIENT_ID` and `BING_OAUTH_CLIENT_SECRET`.
4. Requested OAuth scopes (`src/platforms/bing/scopes.ts`):
   - **Read-only connect**: `webmaster.read`
   - **Allow changes connect**: `webmaster.manage`
5. Operational notes for Bing review / support:
   - Authorization codes expire in **5 minutes** (`PlatformOAuth.finishBing`).
   - Bing documents no programmatic token revocation endpoint, so clicking **Disconnect and revoke** on `/connections` wipes the encrypted refresh token locally and instructs the user to remove the app in Bing Webmaster Tools.

---

## 6. Post-Config Preflight Checklist

Once all credentials are in `.env` and the server is running:

1. Verify public URLs return `200 OK`:
   - `GET ${PUBLIC_URL}/` (lists MCP URL + links to Privacy/Terms/Data Deletion)
   - `GET ${PUBLIC_URL}/privacy`
   - `GET ${PUBLIC_URL}/terms`
   - `GET ${PUBLIC_URL}/data-deletion`
2. Sign in to `${PUBLIC_URL}/connections` as owner/admin and verify every **Connect ...** button renders (not `"not configured on this server"`).
3. Test read-only + write OAuth connect flows for all 6 platforms (`google_ads`, `meta_ads`, `google_search_console`, `google_analytics`, `google_tag_manager`, `bing_webmaster`), link accounts under **Links**, and confirm `list_accounts` + `get_property_links` return all connected resources.
4. Call `get_tool_error_report` after a test run to confirm zero `invalid_tool` / `invalid_argument` / `permission_denied` errors before recording your review demo videos.
