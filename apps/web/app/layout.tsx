import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  // Relative canonical and Open Graph URLs resolve against the public site address.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://ads-mcp.anantron.com"),
  title: "JackOfAds: let Claude and ChatGPT run your ads, with your approval",
  description:
    "Connect Google Ads, Meta Ads, Search Console, GA4, Tag Manager and Bing once. Ask Claude, ChatGPT or Cursor for reports and changes. Nothing changes until a person approves it.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fdfdfd" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0e12" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
