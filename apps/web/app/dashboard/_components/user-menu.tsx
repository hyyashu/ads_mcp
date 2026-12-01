"use client";

import Link from "next/link";
import { ChevronsUpDown, LogOut, Settings } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { apiSend } from "@/lib/dashboard/client";
import type { Me } from "@/lib/dashboard/types";

/** Account menu at the bottom of the sidebar. Sign out ends the session on the server, then goes to the sign-in page. */
export function UserMenu({ me, live = false }: { me: Me; live?: boolean }) {
  async function signOut() {
    if (live) await apiSend("/auth/logout", "POST").catch(() => undefined);
    window.location.assign("/login");
  }
  const initials = me.email.slice(0, 2).toUpperCase();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-surface-muted">
        <Avatar className="size-9">
          <AvatarFallback className="bg-brand-tint text-sm font-medium text-brand-ink">{initials}</AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink">{me.email}</span>
          <span className="block truncate text-xs text-ink-muted">
            {me.workspace} · {me.role[0]!.toUpperCase() + me.role.slice(1)}
          </span>
        </span>
        <ChevronsUpDown className="size-4 text-ink-subtle" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-60">
        <DropdownMenuLabel className="font-normal text-ink-muted">{me.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard/settings">
            <Settings /> Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={signOut}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
