import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Chennai Startup Map: every startup building in Chennai", template: "%s · Chennai Startup Map" },
  description: "Find Chennai startups on a map. Search by sector and neighbourhood, see who's hiring, and discover IIT Madras spinouts, SaaS companies and deeptech teams.",
  openGraph: { siteName: "Chennai Startup Map", type: "website", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0b0610", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
