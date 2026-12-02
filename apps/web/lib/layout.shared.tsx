import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { Logo } from "@/components/brand/Logo";

/** Header of the docs: logo, and links back to the site and the dashboard. */
export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="flex items-center gap-2 font-medium text-ink-strong">
          <Logo size={24} /> JackOfAds <span className="font-normal text-ink-muted">Docs</span>
        </span>
      ),
      url: "/docs",
    },
    links: [
      { text: "Home", url: "/" },
      { text: "Setup", url: "/setup" },
      { text: "Pricing", url: "/pricing" },
      { text: "Dashboard", url: "/dashboard" },
    ],
  };
}
