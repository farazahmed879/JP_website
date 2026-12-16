import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import { AOS_READY_SCRIPT, AosObserver } from "@/components/site/AosObserver";
import { FormOverlay, PopupProvider } from "@/components/site/Popups";
import { siteConfig } from "@/lib/site";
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
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

/**
 * Root layout of the public site. The admin panel gets its own root layout in Phase 4, so the
 * theme CSS never loads there (switching between them is a full page load by design).
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={plex.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: AOS_READY_SCRIPT }} />
      </head>
      <body>
        <PopupProvider>
          {children}
          <FormOverlay />
        </PopupProvider>
        <AosObserver />
      </body>
    </html>
  );
}
