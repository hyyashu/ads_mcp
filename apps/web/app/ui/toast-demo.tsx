"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ToastDemo() {
  return (
    <Button variant="outline" onClick={() => toast.success("Change approved", { description: "Google Ads applied 3 negative keywords." })}>
      Show toast
    </Button>
  );
}
