import type { Metadata } from "next";
import { CheckCircle2, Eye, KeyRound, ListChecks, Lock, ShieldCheck, UserCheck, Zap } from "lucide-react";
import { Band, Cta, PageHero } from "@/components/site/chrome";

export const metadata: Metadata = {
  title: "Security and approvals · JackOfAds",
  description: "How JackOfAds keeps AI changes to your ad accounts safe: a server-enforced approval queue, read-only connections, automation limits, encrypted tokens and no stored ad data.",
  alternates: { canonical: "/security" },
};

const PILLARS = [
  {
    icon: ShieldCheck,
    title: "Every change waits for a person",
    text: "When your AI asks to change an account, the server records exactly what would change (each setting, before and after) and holds it. It runs only after a signed-in owner or admin approves it in the browser. Approval is enforced by the server, not by asking the AI to behave.",
  },
  {
    icon: UserCheck,
    title: "An AI can never approve its own changes",
    text: "Approvals are only possible from a browser session on JackOfAds, with same-site checks. The tokens AI apps use cannot reach the approval endpoints at all.",
  },
  {
    icon: CheckCircle2,
    title: "Checked again before it runs",
    text: "Just before an approved change runs, the live state is read again. If the account changed since the request, nothing is applied and you are told why. Approving twice never runs a change twice.",
  },
  {
    icon: Eye,
    title: "Read-only when you want it",
    text: "Connect any account read-only, or let an AI app sign in read-only. Change tools are then not even shown to the AI. Members of a workspace only ever get read access.",
  },
  {
    icon: Zap,
    title: "Automation inside your limits",
    text: "Owners can let small, low-risk changes apply on their own: pausing, and budget increases within a percentage and amount you set, with a daily cap. Removals, enabling and large changes always wait for a person.",
  },
  {
    icon: Lock,
    title: "No stored ad data",
    text: "Reports and metrics are fetched live from Google, Meta and Microsoft and returned to your AI app. They are not kept in our database or logs.",
  },
  {
    icon: KeyRound,
    title: "Encrypted, revocable access",
    text: "Platform tokens are encrypted with AES-256-GCM and scoped per product. Disconnect any platform from the dashboard to revoke and delete them; revoke any AI app's access in Settings.",
  },
  {
    icon: ListChecks,
    title: "A full activity log",
    text: "Who requested each change, who approved it (or which rule did), and what the platform replied. Tool arguments and ad content are never written to the log.",
  },
];

export default function SecurityPage() {
  return (
    <>
      <PageHero eyebrow="Security" title="Your AI proposes. You decide." intro="JackOfAds is built so an AI can do the work on your ad and search accounts without being able to spend your money on its own." />
      <Band>
        <div className="grid gap-4 md:grid-cols-2">
          {PILLARS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border bg-surface p-6">
              <span className="inline-grid size-10 place-items-center rounded-md bg-brand-wash text-brand">
                <Icon className="size-5" />
              </span>
              <h2 className="mt-4 mb-2 text-xl font-medium tracking-[-0.6px] text-ink-strong">{title}</h2>
              <p className="text-ink-muted">{text}</p>
            </div>
          ))}
        </div>
      </Band>
      <Band tone="wash" title="How a change flows" intro="The same path for every platform and every AI app.">
        <ol className="grid gap-3 md:grid-cols-4">
          {[
            ["1. Your AI asks", "“Lower the budget of Brand · Search to $40.” The AI calls a change tool."],
            ["2. JackOfAds checks", "It reads the live value, records before and after, and queues the change. The AI is told it is pending."],
            ["3. You decide", "You see the exact change in the dashboard and approve or reject it."],
            ["4. It runs once", "The live state is checked again, the platform applies it, and the result is logged."],
          ].map(([t, d]) => (
            <li key={t} className="rounded-xl border bg-surface p-5">
              <p className="font-medium text-ink">{t}</p>
              <p className="mt-1 text-sm text-ink-muted">{d}</p>
            </li>
          ))}
        </ol>
      </Band>
      <Cta title="See approvals in action" text="Connect an account and ask your AI for a change: it lands in your approval queue." />
    </>
  );
}
