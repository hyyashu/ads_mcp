"use client";

import { useRouter } from "next/navigation";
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
import { apiSend } from "@/lib/dashboard/client";

/** Revokes an AI app's OAuth sign-in or an API token. The app has to sign in again to reach the workspace. */
export function RevokeButton({ id, label, live }: { id: string; label: string; live: boolean }) {
  const router = useRouter();
  async function revoke() {
    if (!live) return void toast("Example data", { description: "Revoking works once the dashboard is connected to your workspace." });
    try {
      await apiSend(`/tokens/${encodeURIComponent(id)}/revoke`, "POST");
      toast.success(`${label} revoked`);
      router.refresh();
    } catch (e) {
      toast.error("Couldn't revoke", { description: e instanceof Error ? e.message : "Please try again." });
    }
  }
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="outline" className="text-danger hover:text-danger">
          Revoke
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revoke {label}?</AlertDialogTitle>
          <AlertDialogDescription>It loses access to this workspace at once. To use it again, connect it again from the AI app.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={revoke}>
            Revoke
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
