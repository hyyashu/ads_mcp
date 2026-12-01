/** Platform initial in a disc, until official logos are added. */
export function PlatformMark({ platform, size = 32 }: { platform: string; size?: number }) {
  const letter: Record<string, string> = { google_ads: "G", meta_ads: "M", google_search_console: "SC", google_analytics: "GA", google_tag_manager: "TM", bing_webmaster: "B" };
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-surface-muted font-semibold text-ink" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">
      {letter[platform] ?? "?"}
    </span>
  );
}
