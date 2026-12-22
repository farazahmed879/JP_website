import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { FormPopups } from "@/components/layout/FormPopups";
import { Header } from "@/components/layout/Header";
import { AOS_READY_SCRIPT, AosObserver } from "@/components/site/AosObserver";
import { FormOverlay, PopupProvider } from "@/components/site/Popups";
import { getNavigation } from "@/content";
import { JsonLd } from "@/components/seo/JsonLd";
import { siteConfig } from "@/lib/site";
import { organizationGraph } from "@/lib/structured-data";
import "@/styles/site.css";

// Self-hosted at build time (no request to Google from visitors). Only the weights the theme uses.
const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-plex",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: siteConfig.name, template: `%s – ${siteConfig.name}` },
  applicationName: siteConfig.name,
  description: siteConfig.description,
  robots: siteConfig.indexable
    ? { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 }
    : { index: false, follow: false },
  openGraph: {
    siteName: siteConfig.name,
    locale: "en_US",
    type: "website",
    images: [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: siteConfig.name }],
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/assets/images/favicon.png", shortcut: "/assets/images/favicon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

/**
 * Root layout of the public site, in the live site's DOM order: mega-menus + header, page
 * sections, popup overlay + popup forms, footer. The admin panel gets its own root layout (Phase 4),
 * so the theme CSS never loads there.
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const navigation = await getNavigation();
  return (
    // AOS_READY_SCRIPT adds `aos-ready` to <html> before hydration on purpose (animations only
    // hide content when JS runs), so React must not flag that class as a mismatch.
    <html lang="en" className={plex.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: AOS_READY_SCRIPT }} />
      </head>
      {/* Browser extensions often add attributes to <body> before React loads. */}
      <body suppressHydrationWarning>
        <PopupProvider>
          <Header navigation={navigation} />
          {children}
          <FormOverlay />
          <FormPopups />
          <Footer footer={navigation.footer} year={new Date().getFullYear()} />
        </PopupProvider>
        <AosObserver />
        <JsonLd data={organizationGraph(navigation)} />
      </body>
    </html>
  );
}
