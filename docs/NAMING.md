# Tool Naming Conventions

All tools in `inventory/tool-registry.json` follow the conventions below.

---

## 1. Format

`snake_case` matching `^[a-z][a-z0-9_]*$`, structured as:

```
<verb>_<platform_token?>_<resource_or_subject>
```

---

## 2. Platform Tokens

| Platform | Rule | Examples |
|---|---|---|
| `google_ads` | **No prefix** (default platform; avoid `google_`) | `list_campaigns`, `create_ad`, `run_gaql` |
| `meta_ads` | Always include `meta_` | `list_meta_campaigns`, `create_meta_ad`, `get_meta_campaign_performance` |
| `google_search_console` | Always include `gsc_` | `list_gsc_sites`, `list_gsc_sitemaps`, `get_gsc_search_performance` |
| `google_analytics` | Always include `ga4_` | `list_ga4_properties`, `run_ga4_report`, `create_ga4_key_event` |
| `google_tag_manager` | Always include `gtm_` | `list_gtm_tags`, `create_gtm_tag`, `update_gtm_tag` |
| `bing_webmaster` | Always include `bing_` | `list_bing_sites`, `add_bing_site`, `remove_bing_site` |
| Combined / cross-platform | **No single-platform prefix** (even when filed under a primary platform's `account_id`) | `analyze_paid_organic_overlap`, `audit_ad_landing_pages`, `get_property_links` |

---

## 3. Canonical Verbs by `action_type`

### `Read`
- **`list_<plural>`**: Returns a collection/array of entities (`list_campaigns`, `list_gtm_tags`, `list_gsc_sitemaps`, `list_bing_country_targets`). Always use a plural noun.
- **`get_<singular_or_report>`**: Returns a single entity, configuration, or metric/report breakdown (`get_campaign_performance`, `get_ad_group_settings`, `get_gtm_live_version`, `get_bing_crawl_stats`). *(Existing `get_<plural>` collection tools are retained for compatibility; new collection tools use `list_<plural>`.)*
- **`run_<query_or_report>`**: Executes a flexible/parameterized query or custom report (`run_gaql`, `run_ga4_report`, `run_ga4_pivot_report`).
- **`inspect_<resource>`**: Inspects a single external URL or resource (`inspect_gsc_url`, `inspect_bing_url`).
- **`search_<plural>`** / **`resolve_<plural>`**: Searches or resolves reference/targeting entities (`search_audiences`, `resolve_google_locations`).
- **Domain lifecycle / helper reads:** `browse_` (`browse_meta_targeting`), `select_` (`select_meta_campaign_type`), `help_` (`help_user_upload`).
- **`report_<problem>`**: Sends a user-approved message to the JackOfAds team and changes nothing in any ad account, so it is filed as `Read` with no approval (`report_tool_problem`). Its MCP hints are not read-only, so clients ask before calling it.
- *Do not use:* `discover_` (use `list_`).

### `Analyze`
- **`analyze_`**: Diagnostic analysis or deterministic classification (`analyze_wasted_spend`, `analyze_meta_catalog_waste`, `analyze_channel_mix`).
- **`compare_`**: Period-over-period or cross-source comparison (`compare_gsc_search_periods`, `compare_conversion_tracking`).
- **`audit_`**: Multi-check configuration or setup audit (`audit_gtm_container`, `audit_utm_tagging`).
- **`validate_`**: Pre-flight asset or readiness validation (`validate_video`, `validate_meta_catalog_readiness`).
- **`optimize_`**: Deterministic allocation/budget recommendation (`optimize_budget_allocation`).
- **`explain_`**: Performance anomaly breakdown (`explain_performance_anomaly`).
- **`find_`**: Gap or opportunity discovery (`find_organic_keyword_gaps`).
- **Domain helper analysis:** `research_` (`research_keywords`), `infer_` (`infer_business_profile`), `suggest_` (`suggest_ad_content`).
- *Do not use:* `check_`, `detect_`, `diagnose_`.

### `Create`
- **`create_`**: Creates a new standalone/top-level entity (`create_search_campaign`, `create_label`, `create_ga4_key_event`, `create_gtm_tag`).
- **`add_`**: Adds a child item, criterion, rule, block, or asset to an existing parent (`add_keywords`, `add_sitelinks`, `add_meta_ad`, `add_bing_url_block`).
- **`link_`**: Associates two existing entities (`link_existing_assets`, `link_negative_keyword_list`, `link_merchant_center`).
- **`submit_`**: Submits items/feeds/fetches to an external index or processing queue (`submit_gsc_sitemap`, `submit_bing_urls`, `submit_bing_url_fetch`).
- **`upload_`**: Uploads offline conversion or event batches (`upload_call_conversions`).
- **Domain lifecycle creates:** `duplicate_` (`duplicate_meta_campaign`), `invite_` (`invite_user`).
- *Do not use:* `attach_` (use `link_`), `block_` / `fetch_` as top-level verbs.

### `Update`
- **`update_`**: Updates fields/settings on an existing resource (`update_campaign`, `update_business_profile`, `update_auto_tagging`).
- **`pause_`** / **`resume_`**: Toggles serving state (`pause_campaign`, `resume_campaign`).
- **`bulk_update_`**: Batch update across multiple IDs (`bulk_update_campaign_status`).
- **Domain lifecycle actions:** `apply_` / `dismiss_` (`apply_recommendations`), `assign_` (`assign_bid_strategy`), `exclude_` (`exclude_account_assets_from_campaign`), `schedule_` / `end_` / `promote_` (`*_experiment`), `publish_` (`publish_gtm_version`), `verify_` (`verify_bing_site`), `request_` (`request_policy_exemption`), `upload_` (`upload_conversion_adjustments`).
- *Do not use:* `set_` (use `update_`), `save_` (use `update_`), `replace_` (use `update_`).

### `Delete`
- **`remove_`**: Removes or deletes a resource, block, or child item (`remove_ad`, `remove_gsc_sitemap`, `remove_bing_url_block`, `remove_ga4_key_event`).
- **`unlink_`**: Removes an association created by `link_` (`unlink_merchant_center`, `unlink_negative_keyword_list`).
- *Do not use:* `delete_` (use `remove_`), `detach_` (use `unlink_`), `unblock_` (use `remove_`).

---

## 4. CRUD Pair Symmetry

- `create_<x>` / `add_<x>` → pair with `remove_<x>` (and `list_<xs>` / `get_<x>`, `update_<x>`).
- `link_<x>` → pair with `unlink_<x>`.
- `submit_<x>` (when removable) → pair with `remove_<x>`.
