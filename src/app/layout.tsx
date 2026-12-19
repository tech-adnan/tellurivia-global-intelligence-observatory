import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { brand, getSiteUrl, pageTitle } from "@/config/brand";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import "./globals.css";

const site = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: site ?? new URL("http://localhost:3000"),
  title: { default: pageTitle(), template: `%s` },
  description: brand.shortDescription,
  applicationName: brand.name,
  keywords: ["global systems", "data observatory", "economy", "energy", "demographics", "trade", "climate", "open data", "interactive globe"],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: brand.assets.icon192, sizes: "192x192", type: "image/png" },
    ],
    apple: "/brand/apple-touch-icon.png",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: brand.fullName,
    description: brand.shortDescription,
    siteName: brand.name,
    type: "website",
    images: [{ url: brand.assets.ogImage, width: 1200, height: 630, alt: `${brand.name} — ${brand.tagline}` }],
  },
  twitter: { card: "summary_large_image", title: brand.fullName, description: brand.shortDescription, images: [brand.assets.ogImage] },
  robots: site ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#070B12",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-dvh">
        <a href="#main" className="skip-link">
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
