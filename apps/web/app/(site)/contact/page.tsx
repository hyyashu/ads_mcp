import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Mail, ShieldCheck } from "lucide-react";
import { Band, PageHero } from "@/components/site/chrome";
import { publicInfo } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact and support · JackOfAds",
  description: "Get help with JackOfAds: setup guides, security and data questions, and how to reach us.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const info = await publicInfo();
  return (
    <>
      <PageHero eyebrow="Contact" title="Get help" intro="Most questions are answered in the setup guides. For anything else, write to us." />
      <Band>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border bg-surface p-6">
            <Mail className="size-6 text-brand" />
            <h2 className="mt-3 mb-2 text-xl font-medium tracking-[-0.6px] text-ink-strong">Email</h2>
            {info.supportEmail ? (
              <a href={`mailto:${info.supportEmail}`} className="font-medium text-brand hover:text-ink">
                {info.supportEmail}
              </a>
            ) : (
              <p className="text-ink-muted">Ask the owner of your JackOfAds workspace, or the person who invited you.</p>
            )}
            <p className="mt-2 text-sm text-ink-muted">Include your workspace name, never passwords or tokens.</p>
          </div>
          <Link href="/docs" className="rounded-xl border bg-surface p-6 hover:border-brand/40">
            <BookOpen className="size-6 text-brand" />
            <h2 className="mt-3 mb-2 text-xl font-medium tracking-[-0.6px] text-ink-strong">Setup guides</h2>
            <p className="text-ink-muted">Connect JackOfAds to Claude, ChatGPT, Cursor, Claude Code or Codex.</p>
          </Link>
          <Link href="/data-deletion" className="rounded-xl border bg-surface p-6 hover:border-brand/40">
            <ShieldCheck className="size-6 text-brand" />
            <h2 className="mt-3 mb-2 text-xl font-medium tracking-[-0.6px] text-ink-strong">Privacy and data</h2>
            <p className="text-ink-muted">Disconnect platforms, revoke access and delete your data.</p>
          </Link>
        </div>
      </Band>
    </>
  );
}
