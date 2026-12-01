"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { apiSend } from "@/lib/dashboard/client";
import type { Platform } from "@/lib/dashboard/types";

/**
 * Connect (or reconnect) a platform: the server returns the platform's consent page, the browser goes there and the platform
 * sends it back to the server's /connect/{platform}/callback, which lands on the dashboard again.
 */
export function ConnectButton({ platform, label, live, variant = "default" }: { platform: Platform; label: string; live: boolean; variant?: "default" | "outline" }) {
  const [busy, setBusy] = useState(false);
  async function go(access: "read" | "write") {
    if (!live) return void toast("Example data", { description: "Connecting works once the dashboard is connected to your workspace." });
    setBusy(true);
    try {
      const { url } = await apiSend<{ url: string }>("/connections/start", "POST", { platform, access });
      window.location.assign(url);
    } catch (e) {
      setBusy(false);
      toast.error("Couldn't start the connection", { description: e instanceof Error ? e.message : "Please try again." });
    }
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant={variant} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : variant === "default" ? <Plus /> : null} {label} <ChevronDown className="opacity-70" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuItem onSelect={() => go("write")} className="flex-col items-start gap-0.5">
          <span className="font-medium">Allow changes</span>
          <span className="text-xs text-ink-muted">Your AI can read and request changes. Every change still needs approval.</span>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => go("read")} className="flex-col items-start gap-0.5">
          <span className="font-medium">Read only</span>
          <span className="text-xs text-ink-muted">Your AI can analyse the account but cannot request changes.</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Disconnect asks first: it revokes the sign-in and removes the accounts, and pending approvals for them can no longer run. */
export function DisconnectButton({ id, platform, accounts, live }: { id: string; platform: string; accounts: number; live: boolean }) {
  const router = useRouter();
  async function disconnect() {
    if (!live) return void toast("Example data", { description: "Disconnecting works once the dashboard is connected to your workspace." });
    try {
      const r = await apiSend<{ revokedAtPlatform: boolean }>(`/connections/${encodeURIComponent(id)}/disconnect`, "POST");
      toast.success(`${platform} disconnected`, { description: r.revokedAtPlatform ? "Access was revoked at the platform too." : "The platform didn't confirm revocation: remove JackOfAds in your account settings there as well." });
      router.refresh();
    } catch (e) {
      toast.error("Couldn't disconnect", { description: e instanceof Error ? e.message : "Please try again." });
    }
  }
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="outline">
          Disconnect
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Disconnect {platform}?</AlertDialogTitle>
          <AlertDialogDescription>
            Your AI will lose access to {accounts === 1 ? "this account" : `these ${accounts} accounts`}, and pending changes for {accounts === 1 ? "it" : "them"} can no longer be applied. You can connect again any time.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={disconnect}>
            Disconnect
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
