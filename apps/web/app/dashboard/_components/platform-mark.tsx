import { BrandLogo, type BrandName } from "@/components/brand/logos";

const KNOWN = new Set<string>(["google_ads", "meta_ads", "google_search_console", "google_analytics", "google_tag_manager", "bing_webmaster"]);

/** The platform's logo in a white disc. */
export function PlatformMark({ platform, size = 32 }: { platform: string; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-full border bg-white" style={{ width: size, height: size }} aria-hidden="true">
      {KNOWN.has(platform) ? <BrandLogo name={platform as BrandName} size={Math.round(size * 0.52)} /> : <span className="text-xs font-semibold text-ink">?</span>}
    </span>
  );
}
