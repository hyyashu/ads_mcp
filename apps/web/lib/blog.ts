import { defineCollections } from "fumadocs-mdx/macro";
import { pageSchema } from "fumadocs-core/source/schema";
import { z } from "zod";

/** Topic groups of the blog, in the order the index shows them. */
export const CLUSTERS = {
  connect: { title: "Connect your AI app", intro: "Step-by-step: give Claude, ChatGPT and other AI apps access to your ad and search accounts." },
  mcp: { title: "MCP for advertisers", intro: "What the Model Context Protocol is, and what it changes for paid media teams." },
  best: { title: "Best tools of 2026", intro: "Honest round-ups of the tools for AI-driven ad management, checked against each product's own site." },
} as const;
export type Cluster = keyof typeof CLUSTERS;

const posts = defineCollections({
  type: "doc",
  dir: "content/blog",
  schema: pageSchema.extend({
    /** YYYY-MM-DD */
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    /** Last meaningful update, YYYY-MM-DD. */
    updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    cluster: z.enum(["connect", "mcp", "best"]),
    author: z.string().default("JackOfAds team"),
  }),
});

export type Post = (typeof posts.entries)[number] & { slug: string };

/** Every post, newest first. The slug is the file name. */
export const POSTS: Post[] = posts.entries
  .map((p) => Object.assign(p, { slug: p.info.path.replace(/\.mdx$/, "") }))
  .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug);

export const formatDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
