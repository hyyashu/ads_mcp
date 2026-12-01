"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/brand/Logo";
import { DashboardNav } from "./nav";

export function MobileNav({ pending }: { pending: number }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[280px] bg-surface p-4">
        <SheetTitle className="mb-4 flex items-center gap-2.5 text-lg font-medium text-ink-strong">
          <Logo size={28} /> JackOfAds
        </SheetTitle>
        <DashboardNav pending={pending} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
