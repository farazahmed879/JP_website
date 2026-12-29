import type { Navigation, OrganizationSchemaConfig, Page, Section } from "@jp/schemas";
import { absoluteUrl, siteConfig } from "./site";

/**
 * schema.org graphs (JSON-LD). Organization and WebSite are described once (in the layout) and the
 * pages point to them by @id, the way Google recommends linking entities.
 */
const ORG_ID = absoluteUrl("/#organization");
const SITE_ID = absoluteUrl("/#website");

function toAbsoluteUrl(value: string): string {
  return /^https?:\/\//i.test(value) ? value : absoluteUrl(value);
}

export function organizationGraph(
  navigation: Navigation,
  orgConfig?: OrganizationSchemaConfig | null,
) {
  const phone = navigation.footer.phone || siteConfig.phone;
  const email = navigation.footer.email || siteConfig.email;
  const orgName = orgConfig?.name?.trim() || siteConfig.name;
  const orgUrl = orgConfig?.url?.trim() || absoluteUrl("/");
  const logoUrl = orgConfig?.logoUrl?.trim()
    ? toAbsoluteUrl(orgConfig.logoUrl.trim())
    : absoluteUrl(siteConfig.logo);
  const sameAs = (orgConfig?.sameAs ?? []).map((u) => u.trim()).filter(Boolean);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: orgName,
        legalName: siteConfig.legalName,
        url: orgUrl,
        logo: { "@type": "ImageObject", url: logoUrl },
        description: siteConfig.description,
        ...(sameAs.length > 0 ? { sameAs } : {}),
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
        url: orgUrl,
        name: orgName,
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

/** Extracts Q&A items from any visible FAQ section (`serviceFaqs`) or CustomBlock FAQ accordion. */
function extractFaqItems(
  sections: readonly Section[],
): Array<{ question: string; answer: string }> {
  const out: Array<{ question: string; answer: string }> = [];
  for (const section of sections) {
    if (section.hidden) continue;
    if (section.type === "serviceFaqs") {
      for (const item of section.items) {
        const q = clean(item.question);
        const a = clean(item.answer);
        if (q && a) out.push({ question: q, answer: a });
      }
    }
    if (section.type === "customBlock") {
      for (const item of section.items) {
        if (item.kind === "accordion") {
          for (const row of item.items) {
            const q = clean(row.title);
            const a = clean(row.body);
            if (q && a) out.push({ question: q, answer: a });
          }
        }
      }
    }
    if (Array.isArray(section.extraItems)) {
      for (const item of section.extraItems) {
        if (item.kind === "accordion") {
          for (const row of item.items) {
            const q = clean(row.title);
            const a = clean(row.body);
            if (q && a) out.push({ question: q, answer: a });
          }
        }
      }
    }
  }
  return out;
}

export function pageGraph(page: Page): Record<string, unknown> | null {
  const url = page.seo.canonicalUrl
    ? toAbsoluteUrl(page.seo.canonicalUrl)
    : absoluteUrl(`/${page.slug}`);
  const segments = page.slug ? page.slug.split("/") : [];
  const schemaType = page.seo.schemaType;
  const pageTitle = clean(page.seo.title);
  const pageDesc = page.seo.description;
  const imageUrl = page.seo.ogImage ? toAbsoluteUrl(page.seo.ogImage) : undefined;

  const graph: Record<string, unknown>[] = [];

  if (schemaType !== "None") {
    graph.push({
      "@type":
        page.slug === "contact-us"
          ? "ContactPage"
          : page.slug === "our-company"
            ? "AboutPage"
            : "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: pageTitle,
      description: pageDesc,
      isPartOf: { "@id": SITE_ID },
      about: { "@id": ORG_ID },
      inLanguage: "en",
      ...(segments.length ? { breadcrumb: { "@id": `${url}#breadcrumb` } } : {}),
    });

    if (schemaType === "Service") {
      graph.push({
        "@type": "Service",
        "@id": `${url}#service`,
        name: pageTitle,
        description: pageDesc,
        url,
        provider: { "@id": ORG_ID },
        areaServed: "Worldwide",
        ...(imageUrl ? { image: imageUrl } : {}),
      });
    } else if (schemaType === "SoftwareApplication") {
      graph.push({
        "@type": "SoftwareApplication",
        "@id": `${url}#software`,
        name: pageTitle,
        description: pageDesc,
        url,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        publisher: { "@id": ORG_ID },
        ...(imageUrl ? { image: imageUrl } : {}),
      });
    } else if (schemaType === "Article") {
      graph.push({
        "@type": "Article",
        "@id": `${url}#article`,
        headline: pageTitle,
        description: pageDesc,
        url,
        mainEntityOfPage: { "@id": `${url}#webpage` },
        author: { "@id": ORG_ID },
        publisher: { "@id": ORG_ID },
        inLanguage: "en",
        ...(imageUrl ? { image: imageUrl } : {}),
      });
    }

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
              name: last ? pageTitle : (SEGMENT_NAMES[seg] ?? seg),
              ...(last ? { item: url } : {}),
            };
          }),
        ],
      });
    }
  }

  const faqItems = extractFaqItems(page.sections);
  if (faqItems.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: faqItems.map((qa) => ({
        "@type": "Question",
        name: qa.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: qa.answer,
        },
      })),
    });
  }

  if (graph.length === 0) return null;
  return { "@context": "https://schema.org", "@graph": graph };
}
