import { createFromSource } from "fumadocs-core/search/server";
import { source } from "@/lib/source";

/** Search for the docs (the search dialog calls it). Not under /api, which belongs to the JackOfAds server. */
export const { GET } = createFromSource(source, { language: "english" });
