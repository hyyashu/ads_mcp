import Link from "next/link";
import { AuthAside } from "./_components/AuthAside";
import { Logo } from "@/components/brand/Logo";

/** Split screen for sign in, sign up and password reset: product story on the left (hidden on small screens), the form on the right. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh bg-bg font-sans lg:grid-cols-[minmax(0,9fr)_minmax(0,7fr)]">
      <AuthAside />
      <main className="flex min-h-svh flex-col px-4 py-8 sm:px-10">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-medium tracking-[-0.8px] text-ink-strong lg:hidden" aria-label="JackOfAds home">
          <Logo size={30} />
          JackOfAds
        </Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[440px]">{children}</div>
        </div>
        <nav aria-label="Legal" className="flex justify-center gap-3 text-sm">
          <a href="/terms" className="text-brand hover:text-ink">
            Terms of Service
          </a>
          <span aria-hidden="true" className="text-ink-subtle">
            ·
          </span>
          <a href="/privacy" className="text-brand hover:text-ink">
            Privacy Policy
          </a>
        </nav>
      </main>
    </div>
  );
}
