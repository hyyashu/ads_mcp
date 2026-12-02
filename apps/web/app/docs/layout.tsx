import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { RootProvider } from "fumadocs-ui/provider/next";
import { baseOptions } from "@/lib/layout.shared";
import { source } from "@/lib/source";

/**
 * The docs use Fumadocs' layout (sidebar, search, table of contents). Colors come from the site's design tokens
 * (globals.css), which follow the OS light/dark setting, so the docs do not run their own theme switcher.
 */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RootProvider theme={{ enabled: false }} search={{ options: { api: "/docs-search" } }}>
      <DocsLayout tree={source.getPageTree()} {...baseOptions()} themeSwitch={{ enabled: false }}>
        {children}
      </DocsLayout>
    </RootProvider>
  );
}
