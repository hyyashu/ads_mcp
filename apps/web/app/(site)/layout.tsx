import { SiteFooter, SiteHeader } from "@/components/site/chrome";

/** Public marketing and docs pages: shared header and footer. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-bg font-sans">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
