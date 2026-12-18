import type { PageContent, Section } from "@jp/schemas";
import { asset, createStarterSection, makeSectionId } from "./layers";

export type BlueprintId =
  | "jp-homepage"
  | "service-page"
  | "sub-service-page"
  | "service-category"
  | "product-page"
  | "industry-page"
  | "case-study"
  | "blog-article"
  | "blank";

export const BLUEPRINT_CATEGORIES = [
  "Starter",
  "Services & Solutions",
  "Editorial & Proof",
] as const;

export type BlueprintCategory = (typeof BLUEPRINT_CATEGORIES)[number];

export type BlueprintMeta = {
  id: BlueprintId;
  name: string;
  category: BlueprintCategory;
  badge: string;
  defaultSlugPrefix: string;
  description: string;
};

export const BLUEPRINT_LIST: readonly BlueprintMeta[] = [
  {
    id: "jp-homepage",
    name: "Jami Partners Homepage",
    category: "Starter",
    badge: "9 sections",
    defaultSlugPrefix: "",
    description:
      "Complete flagship homepage with hero slider, 3 service pillars, client logos, practices grid, case studies, partners, careers, and contact form.",
  },
  {
    id: "blank",
    name: "Blank Canvas",
    category: "Starter",
    badge: "Empty",
    defaultSlugPrefix: "",
    description:
      "Clean slate with SEO defaults ready to compose section-by-section from the Blocks drawer.",
  },
  {
    id: "service-page",
    name: "Individual Service Page",
    category: "Services & Solutions",
    badge: "6 sections",
    defaultSlugPrefix: "services/",
    description:
      "End-to-end service layout with hero banner, capability module cards, delivery value accordion, strategy callout, case studies, and enquiry form.",
  },
  {
    id: "sub-service-page",
    name: "Sub-Service Page",
    category: "Services & Solutions",
    badge: "6 sections",
    defaultSlugPrefix: "services/",
    description:
      "Specialized practice page featuring technical intro & checklist, challenges solved, delivery KPI metrics, CTA strip, and contact form.",
  },
  {
    id: "service-category",
    name: "Service Category",
    category: "Services & Solutions",
    badge: "5 sections",
    defaultSlugPrefix: "services/",
    description:
      "Practice hub with interactive capability tabs, expandable execution tracks accordion, client case studies, and contact block.",
  },
  {
    id: "product-page",
    name: "Product Page",
    category: "Services & Solutions",
    badge: "7 sections",
    defaultSlugPrefix: "products/",
    description:
      "Full product showcase with crumbs banner, sticky anchor nav, market gap analysis, purpose & icon grid, module cards, trusted logos, and lead form.",
  },
  {
    id: "industry-page",
    name: "Industry Page",
    category: "Services & Solutions",
    badge: "6 sections",
    defaultSlugPrefix: "industries/",
    description:
      "Vertical solution blueprint with industry banner, regulatory challenges, tailored capabilities, client showcase grid, case studies, and form.",
  },
  {
    id: "case-study",
    name: "Case Study",
    category: "Editorial & Proof",
    badge: "6 sections",
    defaultSlugPrefix: "case-studies/",
    description:
      "Client engagement story covering executive banner, business problem & quote, solution architecture, verified ROI metrics, CTA, and enquiry form.",
  },
  {
    id: "blog-article",
    name: "Blog/Article",
    category: "Editorial & Proof",
    badge: "5 sections",
    defaultSlugPrefix: "insights/",
    description:
      "Thought-leadership editorial layout with article header, thesis & key takeaways, architecture visual diagram, deep-dive accordion, and CTA strip.",
  },
];

const starter = <T extends Section["type"]>(type: T): Extract<Section, { type: T }> =>
  createStarterSection(type) as unknown as Extract<Section, { type: T }>;

/**
 * Builds a fresh, schema-valid `PageContent` skeleton for any of the 9 blueprints with unique
 * section IDs so multiple blueprint loads or duplications never collide.
 */
export function buildBlueprintContent(
  id: BlueprintId,
  opts?: { title?: string; slug?: string },
): PageContent {
  const customTitle = opts?.title?.trim();

  switch (id) {
    case "blank":
      return {
        seo: {
          title: customTitle || "Untitled Page",
          description:
            "Jami Partners delivers custom software development, enterprise platform implementation, and high-performing engineering teams.",
        },
        sections: [],
      };

    case "jp-homepage": {
      return {
        seo: {
          title: customTitle || "Jami Partners – Technology Execution Company",
          description:
            "Jami Partners is a future driven software firm offering software development, platform implementation and resource augmentation for enterprises, startups and consulting firms.",
        },
        sections: [
          {
            id: makeSectionId("heroSlider"),
            type: "heroSlider",
            slides: [
              {
                variant: "",
                title: "Turning your \nideas into reality",
                text: "You focus on business while we take care of your tech",
                buttonLabel: "Let's Build Together",
                animate: true,
              },
              {
                variant: "bannerTwo",
                title: "Technology \nExecution \nCompany",
                text: "Whether you are an Enterprise, Startup or a Consulting Firm, we take pride in our ability to execute technology projects as a reliable delivery partner",
                buttonLabel: "Let's Build Together",
              },
              {
                variant: "bannerThree",
                title: "Delivering today for a \nbetter tomorrow",
                text: "Leveraging AI & Emerging Technologies we help clients build innovation driven solutions in their journey of digital transformation",
                fullWidthText: true,
                buttonLabel: "Let's Build Together",
              },
            ],
          },
          starter("introPillars"),
          starter("clientLogos"),
          {
            id: makeSectionId("practices"),
            type: "practices",
            heading: "Some Of Our Highlighted Practices",
            items: [
              {
                image: asset(
                  "/assets/images/featured-services/highlighted-practices-img1.jpg",
                  596,
                  330,
                ),
                title: "AI Based \nDevelopment",
              },
              {
                image: asset(
                  "/assets/images/featured-services/highlighted-practices-img3.jpg",
                  345,
                  330,
                ),
                title: "Software\n Development",
              },
              {
                image: asset(
                  "/assets/images/featured-services/highlighted-practices-img2.jpg",
                  351,
                  330,
                ),
                title: "Salesforce\n Implementation",
              },
              {
                image: asset(
                  "/assets/images/featured-services/highlighted-practices-img4.jpg",
                  596,
                  330,
                ),
                title: "Design Studio - \nExperience Farms",
              },
              {
                image: asset(
                  "/assets/images/featured-services/highlighted-practices-img5.jpg",
                  768,
                  432,
                ),
                title: "LSEG Products\n / Platforms",
              },
              {
                image: asset(
                  "/assets/images/featured-services/highlighted-practices-img6.jpg",
                  469,
                  209,
                ),
                title: "Shariah Compliant Pool\n Management System",
                href: "/products/pool-management-system",
                linkLabel: "Pool Management Systems",
              },
              {
                image: asset(
                  "/assets/images/featured-services/highlighted-practices-img7.jpg",
                  469,
                  209,
                ),
                title: "Biometric Product\n Suite",
                href: "/products/biometric-suite",
                linkLabel: "Biometric Suite",
              },
            ],
          },
          starter("caseStudies"),
          starter("cta"),
          starter("partnersNetwork"),
          starter("joinTeam"),
          starter("contactBlock"),
        ],
      };
    }

    case "service-page": {
      const title = customTitle || "Enterprise Platform Implementation";
      return {
        seo: {
          title,
          description: `${title}: end-to-end architecture, agile implementation, and scalable engineering execution by Jami Partners.`,
        },
        sections: [
          {
            ...starter("pageBanner"),
            breadcrumb: { label: title, bold: true },
            eyebrow: "Technology Execution Services —",
            title,
            text: "From solution blueprint to production rollout, our specialists align technology execution directly with measurable business outcomes.",
            buttonLabel: "Book A Discovery Call",
          },
          starter("moduleCards"),
          starter("whyWork"),
          starter("focusBanner"),
          starter("caseStudies"),
          starter("contactBlock"),
        ],
      };
    }

    case "sub-service-page": {
      const title = customTitle || "Odoo ERP Implementation & Customization";
      return {
        seo: {
          title,
          description: `${title}: modular configuration, custom workflows, third-party integrations, and managed enterprise rollout.`,
        },
        sections: [
          {
            ...starter("pageBanner"),
            breadcrumb: { label: title, bold: true },
            eyebrow: "Specialized Practice —",
            title,
            text: "Deploy tailored workflows, automated reporting, and seamless ecosystem integrations with zero operational disruption.",
            buttonLabel: "Talk To A Specialist",
          },
          starter("productIntro"),
          starter("challengeCards"),
          starter("productStats"),
          starter("cta"),
          starter("contactBlock"),
        ],
      };
    }

    case "service-category": {
      const title = customTitle || "Services & Practice Areas";
      return {
        seo: {
          title,
          description:
            "Software development, enterprise platform implementation, and dedicated resource augmentation practices at Jami Partners.",
        },
        sections: [
          {
            ...starter("pageBanner"),
            breadcrumb: { label: title, bold: true },
            eyebrow: "From Ideas To Execution —",
            title: customTitle || "Engineering the Future Through Technology",
            text: "Comprehensive technology services spanning custom software engineering, platform implementation, and high-performing delivery teams.",
            buttonLabel: "Let's Build Together",
          },
          starter("serviceTabs"),
          starter("serviceAccordion"),
          starter("caseStudies"),
          starter("contactBlock"),
        ],
      };
    }

    case "product-page": {
      const title = customTitle || "Enterprise Product Suite";
      return {
        seo: {
          title,
          description: `${title}: automated compliance, real-time visibility, and enterprise-grade integration engineered by Jami Partners.`,
        },
        sections: [
          {
            ...starter("productBanner"),
            crumbs: ["Products", title],
            eyebrow: "Enterprise Software Product",
            title: title.toUpperCase(),
            byline: "Jami Partners",
          },
          {
            id: makeSectionId("productNav"),
            type: "productNav",
            items: [
              { target: "market", label: "Market Gap" },
              { target: "overview", label: "Product Overview" },
              { target: "capabilities", label: "Core Modules" },
            ],
          },
          starter("marketGap"),
          starter("purpose"),
          starter("moduleCards"),
          starter("logoRow"),
          starter("contactBlock"),
        ],
      };
    }

    case "industry-page": {
      const title = customTitle || "Banking & Financial Services";
      return {
        seo: {
          title: `${title} Solutions`,
          description: `Regulated digital onboarding, core banking integrations, and compliant financial platforms for ${title}.`,
        },
        sections: [
          {
            ...starter("pageBanner"),
            variant: "whiteText righBg",
            background: "/assets/images/banners/about.jpg",
            breadcrumb: { label: title, bold: true },
            eyebrow: "Industry Vertical —",
            title: customTitle || "Digital Execution for Regulated Financial Institutions",
            text: "Modernize customer journeys, automate regulatory compliance, and integrate mission-critical core platforms with confidence.",
            buttonLabel: "Discuss Your Roadmap",
          },
          starter("challengeCards"),
          starter("purpose"),
          starter("clientGrid"),
          starter("caseStudies"),
          starter("contactBlock"),
        ],
      };
    }

    case "case-study": {
      const title = customTitle || "Digital Onboarding Transformation";
      return {
        seo: {
          title: `${title} – Case Study`,
          description: `How Jami Partners delivered ${title} with measurable speed, compliance, and operational cost reduction.`,
        },
        sections: [
          {
            ...starter("pageBanner"),
            variant: "whiteText",
            background: "/assets/images/banners/banner-service.jpg",
            breadcrumb: { label: "Case Study", bold: true },
            eyebrow: "Client Success Story —",
            title,
            text: "Replacing manual verification bottlenecks with an automated, compliant mobile onboarding architecture across nationwide channels.",
          },
          {
            ...starter("marketGap"),
            eyebrow: "The Client Challenge",
            heading:
              "High drop-off rates and manual back-office verification slowed customer growth",
          },
          {
            ...starter("productIntro"),
            eyebrow: "Solution Architecture",
            heading: "End-to-end mobile SDK and automated middle-office orchestration",
          },
          starter("productStats"),
          starter("cta"),
          starter("contactBlock"),
        ],
      };
    }

    case "blog-article": {
      const title = customTitle || "Architecting Enterprise AI & Platform Modernization";
      return {
        seo: {
          title,
          description: `${title}: practical engineering strategies and governance patterns from the Jami Partners delivery team.`,
        },
        sections: [
          {
            ...starter("pageBanner"),
            variant: "whiteText contactBanner",
            background: "/assets/images/banners/contact-us.jpg",
            breadcrumb: { label: "Insights & Articles", bold: true },
            eyebrow: "Engineering Insights · 6 Min Read",
            title,
            text: "Practical lessons on moving enterprise platforms from experimental proofs-of-concept to governed, high-availability production systems.",
          },
          {
            ...starter("storyValues"),
            eyebrow: "Executive Thesis",
            valuesTitle: "Three Core Takeaways",
          },
          starter("imageBlock"),
          {
            ...starter("whyWork"),
            eyebrow: "Implementation Playbook",
            accordionTitle: "Recommended Execution Phases",
          },
          starter("cta"),
        ],
      };
    }
  }
}
