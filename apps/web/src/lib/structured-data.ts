import type { Navigation, Page } from "@jp/schemas";
import { absoluteUrl, siteConfig } from "./site";

/**
 * schema.org graphs (JSON-LD). Organization and WebSite are described once (in the layout) and the
 * pages point to them by @id, the way Google recommends linking entities.
 */
const ORG_ID = absoluteUrl("/#organization");
const SITE_ID = absoluteUrl("/#website");

export function organizationGraph(navigation: Navigation) {
  const phone = navigation.footer.phone || siteConfig.phone;
  const email = navigation.footer.email || siteConfig.email;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: siteConfig.name,
        legalName: siteConfig.legalName,
        url: absoluteUrl("/"),
        logo: { "@type": "ImageObject", url: absoluteUrl(siteConfig.logo) },
        description: siteConfig.description,
        email,
        telephone: phone,
        address: { "@type": "PostalAddress", ...siteConfig.address },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "sales",
          telephone: phone,
          email,
          areaServed: "Worldwide",
          availableLanguage: ["English"],
        },
      },
      {
        "@type": "WebSite",
        "@id": SITE_ID,
        url: absoluteUrl("/"),
        name: siteConfig.name,
        description: siteConfig.description,
        publisher: { "@id": ORG_ID },
        inLanguage: "en",
      },
    ],
  };
}

/** Page title without the "**" emphasis markers and line breaks used in content. */
const clean = (s: string) => s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

const SEGMENT_NAMES: Record<string, string> = { products: "Products" };

export function pageGraph(page: Page) {
  const url = absoluteUrl(`/${page.slug}`);
  const segments = page.slug ? page.slug.split("/") : [];
  const graph: Record<string, unknown>[] = [
    {
      "@type":
        page.slug === "contact-us"
          ? "ContactPage"
          : page.slug === "our-company"
            ? "AboutPage"
            : "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: clean(page.seo.title),
      description: page.seo.description,
      isPartOf: { "@id": SITE_ID },
      about: { "@id": ORG_ID },
      inLanguage: "en",
      ...(segments.length ? { breadcrumb: { "@id": `${url}#breadcrumb` } } : {}),
    },
  ];
  if (segments.length) {
    // Home > (Products >) Page. Intermediate segments without a page of their own get no URL.
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
        ...segments.map((seg, i) => {
          const last = i === segments.length - 1;
          return {
            "@type": "ListItem",
            position: i + 2,
            name: last ? clean(page.seo.title) : (SEGMENT_NAMES[seg] ?? seg),
            ...(last ? { item: url } : {}),
          };
        }),
      ],
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}
