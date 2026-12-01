"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, CheckCircle2, LayoutDashboard, Plug, Settings, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/approvals", label: "Approvals", icon: CheckCircle2, count: "pending" as const },
  { href: "/dashboard/connections", label: "Connections", icon: Plug },
  { href: "/dashboard/automation", label: "Automation rules", icon: Zap },
  { href: "/dashboard/activity", label: "Activity", icon: Activity },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

/** Sidebar navigation. `pending` is the number of approvals waiting, shown as a badge. */
export function DashboardNav({ pending, onNavigate }: { pending: number; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="Dashboard" className="grid gap-1">
      {ITEMS.map(({ href, label, icon: Icon, count }) => {
        const active = href === "/dashboard" ? path === href : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] font-medium transition-colors",
              active ? "bg-brand-wash text-brand-ink" : "text-ink-muted hover:bg-surface-muted hover:text-ink",
            )}
          >
            <Icon className={cn("size-[18px]", active ? "text-brand" : "text-ink-subtle")} strokeWidth={1.75} />
            <span className="flex-1">{label}</span>
            {count && pending > 0 ? <span className="rounded-full bg-brand px-2 py-px text-xs font-semibold text-on-brand tabular-nums">{pending}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
