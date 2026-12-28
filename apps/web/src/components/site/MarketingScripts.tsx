"use client";

import type { PublicMarketingSettings } from "@jp/schemas";
import { usePathname } from "next/navigation";
import Script from "next/script";

const SAFE_GTM = /^GTM-[A-Z0-9]{4,12}$/;
const SAFE_GA4 = /^G-[A-Z0-9]{4,16}$/;
const SAFE_CLARITY = /^[a-zA-Z0-9_-]{4,40}$/;

/**
 * Loads GTM, GA4, and Microsoft Clarity asynchronously (`afterInteractive`) on public pages ONLY.
 * Strictly excluded from `/admin/*` and `/admin/live-preview/*` (and `/admin/preview/*`).
 */
export function MarketingScripts({ settings }: { settings: PublicMarketingSettings }) {
  const pathname = usePathname();

  if (!settings.trackingEnabled || !pathname || pathname.startsWith("/admin")) {
    return null;
  }

  const gtmId = settings.gtmId && SAFE_GTM.test(settings.gtmId) ? settings.gtmId : null;
  const ga4Id =
    settings.ga4MeasurementId && SAFE_GA4.test(settings.ga4MeasurementId)
      ? settings.ga4MeasurementId
      : null;
  const clarityId =
    settings.clarityProjectId && SAFE_CLARITY.test(settings.clarityProjectId)
      ? settings.clarityProjectId
      : null;

  if (!gtmId && !ga4Id && !clarityId) return null;

  return (
    <>
      {gtmId && (
        <>
          <Script id="jp-gtm-init" strategy="afterInteractive">
            {`(function(w,d,s,l,i){if(w.location.pathname.indexOf('/admin')===0)return;w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(gtmId)});`}
          </Script>
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(gtmId)}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
              title="Google Tag Manager"
            />
          </noscript>
        </>
      )}

      {ga4Id && (
        <>
          <Script
            id="jp-ga4-src"
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`}
            strategy="afterInteractive"
          />
          <Script id="jp-ga4-init" strategy="afterInteractive">
            {`if(window.location.pathname.indexOf('/admin')!==0){window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(ga4Id)});}`}
          </Script>
        </>
      )}

      {clarityId && (
        <Script id="jp-clarity-init" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){if(c.location.pathname.indexOf('/admin')===0)return;c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src='https://www.clarity.ms/tag/'+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,'clarity','script',${JSON.stringify(clarityId)});`}
        </Script>
      )}
    </>
  );
}
