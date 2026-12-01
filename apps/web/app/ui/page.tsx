import type { Metadata } from "next";
import { Check, Plus, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ToastDemo } from "./toast-demo";

export const metadata: Metadata = { title: "UI kit · JackOfAds", robots: { index: false } };

/** Internal page: every shadcn/ui component in the JackOfAds theme, for checking the design before building the dashboard. */
export default function UiKit() {
  return (
    <main className="mx-auto grid max-w-5xl gap-10 px-4 py-12 font-sans">
      <header className="grid gap-2">
        <h1 className="text-[40px] leading-tight font-medium tracking-[-0.05em] text-ink-strong">UI kit</h1>
        <p className="text-ink-muted">shadcn/ui components in the JackOfAds design system. Example data.</p>
      </header>

      <section className="grid gap-4">
        <h2 className="text-2xl font-medium tracking-[-0.96px] text-ink-strong">Buttons</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">
            Connect your accounts <Plus />
          </Button>
          <Button>Approve</Button>
          <Button variant="outline">Reject</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Approve removal</Button>
          <Button variant="link">Link</Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Settings">
                <Settings />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Settings</TooltipContent>
          </Tooltip>
          <ToastDemo />
        </div>
      </section>

      <section className="grid gap-4">
        <h2 className="text-2xl font-medium tracking-[-0.96px] text-ink-strong">Badges</h2>
        <div className="flex flex-wrap gap-2">
          <Badge>Works with Claude</Badge>
          <Badge variant="pending">Pending</Badge>
          <Badge variant="approved">Approved</Badge>
          <Badge variant="rejected">Rejected</Badge>
          <Badge variant="outline">Read only</Badge>
          <Badge variant="solid">New</Badge>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Add 3 negative keywords</CardTitle>
            <CardDescription>Google Ads · Spring Sale · Search</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            <div className="flex justify-between rounded-lg border px-3 py-2">
              <span className="text-ink-muted">Campaign negatives</span>
              <span>
                <s className="text-ink-subtle">212</s> → <b className="font-medium text-ink">215</b>
              </span>
            </div>
            <div className="flex justify-between rounded-lg border px-3 py-2">
              <span className="text-ink-muted">Daily budget</span>
              <span>
                <s className="text-ink-subtle">$40</s> → <b className="font-medium text-warning">$55</b>
              </span>
            </div>
          </CardContent>
          <CardFooter className="justify-between gap-2">
            <Badge variant="pending">Pending</Badge>
            <div className="flex gap-2">
              <Button variant="outline" className="text-danger">
                Reject
              </Button>
              <Button>
                <Check /> Approve
              </Button>
            </div>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Automation rule</CardTitle>
            <CardDescription>Pre-approve small, low-risk changes.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="rule-name">Rule name</Label>
              <Input id="rule-name" defaultValue="Pause keywords with no conversions" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="rule-limit">Daily limit</Label>
              <Input id="rule-limit" type="number" defaultValue={10} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="rule-on">Rule is on</Label>
              <Switch id="rule-on" defaultChecked />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="rule-notify" defaultChecked />
              <Label htmlFor="rule-notify">Email me when it applies a change</Label>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4">
        <h2 className="text-2xl font-medium tracking-[-0.96px] text-ink-strong">Tabs and table</h2>
        <Tabs defaultValue="pending">
          <TabsList>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          <TabsContent value="pending">
            <div className="overflow-x-auto rounded-xl border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Change</TableHead>
                    <TableHead>Platform</TableHead>
                    <TableHead>Requested by</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    ["Add 3 negative keywords", "Google Ads", "Claude", "pending"],
                    ["Pause ad set “Retargeting 30d”", "Meta Ads", "ChatGPT", "pending"],
                    ["Budget $40 → $55 a day", "Google Ads", "Claude", "approved"],
                    ["Remove ad group “Old promo”", "Google Ads", "Cursor", "rejected"],
                  ].map(([change, platform, who, status]) => (
                    <TableRow key={change}>
                      <TableCell className="font-medium text-ink">{change}</TableCell>
                      <TableCell>{platform}</TableCell>
                      <TableCell>{who}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant={status as "pending" | "approved" | "rejected"}>{status[0]!.toUpperCase() + status.slice(1)}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
          <TabsContent value="history" className="text-ink-muted">
            Approved and rejected changes appear here.
          </TabsContent>
        </Tabs>
      </section>
    </main>
  );
}
