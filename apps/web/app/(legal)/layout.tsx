import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

/** Public legal pages (privacy, terms, data deletion): a simple reading layout. Google and Meta reviewers read these. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-bg font-sans">
      <header className="mx-auto flex max-w-[860px] items-center justify-between px-4 py-6">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-medium tracking-[-0.8px] text-ink-strong">
          <Logo size={30} /> JackOfAds
        </Link>
        <Link href="/login" className="text-sm font-medium text-ink hover:text-brand">
          Log in
        </Link>
      </header>
      <main className="mx-auto max-w-[860px] px-4 pt-6 pb-16">{children}</main>
      <footer className="mx-auto flex max-w-[860px] flex-wrap gap-x-5 gap-y-2 border-t px-4 py-8 text-sm text-ink-muted">
        <Link href="/" className="text-ink-muted hover:text-brand">
          Home
        </Link>
        <Link href="/privacy" className="text-ink-muted hover:text-brand">
          Privacy Policy
        </Link>
        <Link href="/terms" className="text-ink-muted hover:text-brand">
          Terms of Service
        </Link>
        <Link href="/data-deletion" className="text-ink-muted hover:text-brand">
          Data Deletion
        </Link>
      </footer>
    </div>
  );
}
