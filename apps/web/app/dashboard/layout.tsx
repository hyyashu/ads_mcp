import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { getApprovals, getMe, isSample } from "@/lib/dashboard/api";
import { MobileNav } from "./_components/mobile-nav";
import { DashboardNav } from "./_components/nav";
import { UserMenu } from "./_components/user-menu";

export const metadata: Metadata = { title: { default: "Dashboard · JackOfAds", template: "%s · JackOfAds" }, robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [me, { approvals }] = await Promise.all([getMe(), getApprovals()]);
  const pending = approvals.filter((a) => a.status === "pending").length;

  return (
    <div className="min-h-svh bg-bg font-sans lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh flex-col border-r bg-surface p-4 lg:flex">
        <Link href="/dashboard" className="mb-6 flex items-center gap-2.5 px-2 pt-1 text-xl font-medium tracking-[-0.8px] text-ink-strong">
          <Logo size={30} /> JackOfAds
        </Link>
        <DashboardNav pending={pending} />
        <div className="mt-auto grid gap-3">
          <div className="rounded-xl bg-brand-wash p-3 text-sm">
            <p className="font-medium text-ink">Early access</p>
            <p className="mt-0.5 text-ink-muted">All platforms and tools are free while we&apos;re in early access.</p>
          </div>
          <UserMenu me={me} live={!isSample} />
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b bg-surface/90 px-4 py-3 backdrop-blur lg:hidden">
          <MobileNav pending={pending} />
          <Link href="/dashboard" className="flex items-center gap-2 text-lg font-medium text-ink-strong">
            <Logo size={26} /> JackOfAds
          </Link>
        </header>
        <main className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
