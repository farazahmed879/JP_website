import type {
  ComponentLayout,
  ComponentStyleOverride,
  ComponentStylesMap,
  CustomBlockItem,
  ImageAsset,
  Section,
  SectionType,
} from "@jp/schemas";
import {
  customItemLabel,
  customItemPreview,
  customItemTag,
  makeComponentId,
} from "./componentCatalog";
import { defaultFor, humanize, type JsonSchema } from "../SchemaForm";

export type LayerTag =
  "PILL" | "H1" | "H2" | "B1" | "BTN" | "IMG" | "OVL" | "CARD" | "FORM" | "NOTE";

export type LayerBinding = {
  /** Top-level field keys on the section schema belonging to this component. */
  fieldKeys?: string[];
  /** Scoped item inside a 1D array property (e.g. `slides[0].title`). */
  arrayItem?: { prop: string; index: number; subKeys?: string[] };
  /** Scoped item inside a 2D nested array property (e.g. `principles.columns[c][i]`). */
  nestedArrayItem?: { prop: string; outerIndex: number; innerIndex: number; subKeys?: string[] };
  /** Also show the section's embedded shared collection manager (e.g. clientLogos, caseStudies). */
  showCollection?: boolean;
};

export type LayerNode = {
  objectId: string;
  tag: LayerTag;
  label: string;
  preview: string;
  binding?: LayerBinding;
  /** Child sub-components when this node represents an array item (e.g. a Hero Slide or Pillar Card). */
  children?: LayerNode[];
  /** True when this node was added into a template section via `section.extraItems`. */
  isExtraItem?: boolean;
};

export type ArrayLayerItem = {
  objectId: string;
  index: number;
  label: string;
  preview: string;
  hasDomObject: boolean;
  children?: LayerNode[];
  binding: LayerBinding;
};

export type ArrayLayerGroup = {
  prop: string;
  label: string;
  items: ArrayLayerItem[];
  createItem: (nextIndex: number) => unknown;
};

export type SectionStructure = {
  primary: LayerNode[];
  groups: ArrayLayerGroup[];
  allNodes: LayerNode[];
};

export const BLOCK_CATEGORIES = [
  "Hero & Headers",
  "Value & Proof",
  "Grids & Deliverables",
  "Process & FAQs",
  "Editorial & Team",
  "CTAs & Forms",
] as const;

export type BlockCategory = (typeof BLOCK_CATEGORIES)[number];

export type BlockCatalogEntry = {
  type: SectionType;
  label: string;
  category: BlockCategory;
  description: string;
  create: (id: string) => Section;
};

/** Validated public asset helper with intrinsic dimensions from media.json. */
export const asset = (src: string, width: number, height: number, alt?: string): ImageAsset => ({
  src,
  width,
  height,
  ...(alt ? { alt } : {}),
});

const SECTION_LABELS: Partial<Record<string, string>> = {
  heroSlider: "Hero Slider",
  pageBanner: "Page Banner",
  productBanner: "Product Banner",
  productNav: "Anchor Navigation",
  introPillars: "Intro & Pillars",
  clientLogos: "Client Logo Strip",
  logoRow: "Trusted Logo Row",
  clientGrid: "Clients & Partners Grid",
  productIntro: "Product / Solution Intro",
  productStats: "Impact & ROI Stats",
  marketGap: "Market Gap & Quote",
  practices: "Highlighted Practices",
  moduleCards: "Module / Capability Cards",
  challengeCards: "Challenge Cards",
  coreBenefits: "Core Benefits Bento",
  idcServices: "Deliverables & Architecture",
  fingerprintFeatures: "Biometric Feature Split",
  faceFeatures: "Verification Feature Split",
  ocrFeatures: "OCR & Data Flow Split",
  serviceTabs: "Interactive Service Tabs",
  serviceAccordion: "Service Tracks Accordion",
  whyWork: "Value Pillars & Accordion",
  purpose: "Purpose & Capability Grid",
  caseStudies: "Success Stories Carousel",
  storyValues: "Our Story & Values",
  principles: "Principles 3-Column Grid",
  beliefs: "Shared Beliefs Grid",
  partnersNetwork: "Partners Network",
  joinTeam: "Join Our Team",
  customBlock: "Custom Section",
  imageBlock: "Visual Diagram Block",
  cta: "Call to Action Strip",
  focusBanner: "Strategy Callout Banner",
  contactBlock: "Partner Contact Form",
  contactPageForm: "Headquarters Contact Form",
  serviceHero: "Service Hero",
  serviceWhyPillars: "Why Jami Partners",
  serviceCtaBanner: "Service CTA Banner",
  serviceChallenges: "Challenges & Solutions",
  serviceCapabilities: "Core Capabilities",
  serviceBestPractices: "Best Practices",
  serviceProcess: "Our Approach",
  serviceFaqs: "FAQs Accordion",
  serviceCategoryHero: "Service Category Hero",
  serviceSubServices: "Sub-Services Grid",
  serviceCategoryGradient: "Category Gradient & Challenges",
  serviceSplitCta: "Split Feature CTA",
  serviceExecutionModels: "Execution Models",
  serviceStrategyBanner: "Strategy Email Banner",
};

export function sectionDisplayName(type: string): string {
  return SECTION_LABELS[type] ?? humanize(type).replace(/^Cta$/, "Call to Action");
}

let uidCounter = 0;
export function makeSectionId(type: string): string {
  uidCounter = (uidCounter + 1) % 10000;
  return `${type}-${Date.now().toString(36)}-${uidCounter.toString(36)}`;
}

/**
 * Categorized catalog of all 34 active Zod section types with valid starter content and media
 * dimensions so inserting any block updates LivePreview immediately without validation errors.
 */
export const BLOCK_CATALOG: readonly BlockCatalogEntry[] = [
  // ---------- 1. Hero & Headers ----------
  {
    type: "heroSlider",
    label: "Hero Slider",
    category: "Hero & Headers",
    description: "Multi-slide full-width homepage hero with animated headlines and CTAs.",
    create: (id) => ({
      id,
      type: "heroSlider",
      slides: [
        {
          variant: "",
          title: "Turning your \nideas into reality",
          text: "You focus on business while we take care of your technology execution.",
          buttonLabel: "Let's Build Together",
          animate: true,
        },
        {
          variant: "bannerTwo",
          title: "Technology \nExecution \nCompany",
          text: "Reliable delivery partner for Enterprises, Startups, and Consulting Firms.",
          buttonLabel: "Explore Capabilities",
        },
      ],
    }),
  },
  {
    type: "pageBanner",
    label: "Page Banner",
    category: "Hero & Headers",
    description: "Inner-page hero header with breadcrumb, eyebrow, title, copy, and optional CTA.",
    create: (id) => ({
      id,
      type: "pageBanner",
      variant: "whiteText",
      background: "/assets/images/banners/banner-service.jpg",
      breadcrumb: { label: "Services", bold: true },
      column: "col-sm-7",
      alignCenter: true,
      eyebrow: "From Strategy to Execution —",
      title: "Engineering Scalable Digital Platforms",
      text: "Tailored software engineering, enterprise platform implementation, and dedicated delivery teams.",
      buttonLabel: "Schedule a Consultation",
    }),
  },
  {
    type: "productBanner",
    label: "Product Banner",
    category: "Hero & Headers",
    description:
      "Product showcase banner with breadcrumb trail, optional product logo, and byline.",
    create: (id) => ({
      id,
      type: "productBanner",
      crumbs: ["Products", "Enterprise Platform"],
      variant: "whiteText pmsbanner",
      background: "/assets/images/pms/pms-banner.jpg",
      infoClass: "pms",
      eyebrow: "Enterprise-Grade Automation",
      title: "NEXT-GEN PLATFORM SUITE",
      byline: "Jami Partners",
    }),
  },
  {
    type: "productNav",
    label: "Anchor Navigation",
    category: "Hero & Headers",
    description: "Sticky in-page section jump bar linking to section anchor IDs.",
    create: (id) => ({
      id,
      type: "productNav",
      items: [
        { target: "overview", label: "Overview" },
        { target: "capabilities", label: "Core Capabilities" },
        { target: "outcomes", label: "Outcomes" },
      ],
    }),
  },
  {
    type: "serviceHero",
    label: "Service Hero",
    category: "Hero & Headers",
    description: "Light editorial service hero with breadcrumb trail and full-width visual.",
    create: (id) => ({
      id,
      type: "serviceHero",
      crumbs: [
        { label: "Services", href: "/services" },
        { label: "Software Development", href: "/services?tab=tab1" },
        { label: "Product & Platform Dev.", href: "/services/product-platform-development" },
      ],
      eyebrow: "Let’s Build Your Digital Product",
      title: "Product & Platform Development Engineered for Scale and Impact",
      text: "From complex enterprise platforms to high-performance SaaS products, we develop scalable, robust, and secure digital solutions.",
      image: asset("/images/services/product-platform/hero-bg.png", 2752, 1536),
    }),
  },
  {
    type: "serviceCategoryHero",
    label: "Service Category Hero",
    category: "Hero & Headers",
    description:
      "Dark service category hero with breadcrumb overlay and replaceable photo backdrop.",
    create: (id) => ({
      id,
      type: "serviceCategoryHero",
      crumbs: [
        { label: "Services", href: "/services" },
        { label: "Software Development", href: "/services/software-development" },
      ],
      eyebrow: "Innovate & Build Future-Ready Digital Solutions",
      title: "Transform Ideas into Scalable Technology",
      text: "From AI-powered applications to high-performance platforms, we build technology that drives growth, enhances user experiences, and ensures future scalability.",
      image: asset("/images/services/software-development/hero-bg.png", 1656, 891),
    }),
  },

  // ---------- 2. Value & Proof ----------
  {
    type: "introPillars",
    label: "Intro & Pillars",
    category: "Value & Proof",
    description: "Executive positioning statement paired with 3 interactive service pillar cards.",
    create: (id) => ({
      id,
      type: "introPillars",
      heading:
        "Jami Partners is a future-driven software firm serving clients across industries with technology services, products, and teams.",
      subheading:
        "We thrive through mature engineering practices, effective platform implementations, and holistic team augmentation.",
      pillars: [
        {
          boxClass: "boxOne",
          icon: asset("/assets/images/bor-tab-icon1.svg", 46, 46),
          hoverIcon: asset("/assets/images/bor-tab-icon1-color.svg", 46, 46),
          title: "Software \nDevelopment",
          text: "Custom digital products engineered with modern stacks tailored to your business model.",
        },
        {
          boxClass: "boxtwo",
          icon: asset("/assets/images/bor-tab-icon2.svg", 46, 46),
          hoverIcon: asset("/assets/images/bor-tab-icon2-color.svg", 46, 46),
          title: "Platform \nImplementation",
          text: "End-to-end CRM, ERP, and cloud implementations aligned with operational objectives.",
        },
        {
          boxClass: "boxThree",
          icon: asset("/assets/images/bor-tab-icon3.svg", 46, 46),
          hoverIcon: asset("/assets/images/bor-tab-icon3-color.svg", 46, 46),
          title: "Resource \nAugmentation",
          text: "High-ownership engineering squads where outsourced teams collaborate like insourced teams.",
        },
      ],
    }),
  },
  {
    type: "productIntro",
    label: "Product / Solution Intro",
    category: "Value & Proof",
    description: "Two-column solution overview with visual, capability checklist cards, and note.",
    create: (id) => ({
      id,
      type: "productIntro",
      anchor: "overview",
      column: "col-sm-6",
      eyebrow: "Solution Architecture",
      heading: "Built for regulated, high-throughput digital operations",
      text: "Combine modular architecture, real-time APIs, and automated governance controls to accelerate time-to-market without compromising security.",
      image: asset("/assets/images/touchless-images/ban-bot-img.png", 596, 365),
      features: [
        {
          icon: asset("/assets/images/touchless-images/icon-security01.png", 40, 40),
          title: "Modular Core",
          points: ["API-first microservices", "Cloud & on-prem deployment", "Real-time telemetry"],
        },
        {
          icon: asset("/assets/images/touchless-images/icon-security02.png", 40, 40),
          title: "Enterprise Security",
          points: [
            "Role-based access controls",
            "Audit-ready compliance logs",
            "End-to-end encryption",
          ],
        },
        {
          icon: asset("/assets/images/touchless-images/icon-security03.png", 40, 40),
          title: "Seamless Integration",
          points: [
            "Pre-built ERP/CRM connectors",
            "Automated data pipelines",
            "Zero-downtime rollout",
          ],
        },
      ],
      note: "Delivered with **comprehensive SDKs, documentation, and SLA-backed support**.",
    }),
  },
  {
    type: "productStats",
    label: "Impact & ROI Stats",
    category: "Value & Proof",
    description: "Deployment proof block featuring a visual showcase and 6 KPI metric tiles.",
    create: (id) => ({
      id,
      type: "productStats",
      eyebrow: "Verified Delivery Outcomes",
      heading: "Measurable business impact across enterprise deployments",
      text: "Our implementations consistently reduce manual overhead, accelerate customer onboarding, and maintain mission-critical reliability at scale.",
      image: asset("/assets/images/touchless-images/bank-images1.png", 477, 217),
      stats: [
        { value: "5x", label: "Faster Release\nVelocity" },
        { value: "43%", label: "Operational\nCost Reduction" },
        { value: "99.9%", label: "Platform Uptime\n& Reliability" },
        { value: "100%", label: "Automated Audit\nTraceability" },
      ],
    }),
  },
  {
    type: "marketGap",
    label: "Market Gap & Quote",
    category: "Value & Proof",
    description: "Problem-statement checklist paired with a highlighted executive callout card.",
    create: (id) => ({
      id,
      type: "marketGap",
      anchor: "market",
      eyebrow: "The Challenge",
      heading: "Legacy systems struggle to keep pace with modern regulatory and customer demands",
      bulletIcon: asset("/assets/images/pms/remove-square.png", 18, 18),
      points: [
        "Manual spreadsheet reconciliations and fragmented data silos",
        "Slow release cycles due to brittle monolithic integrations",
        "Limited real-time visibility into operational and compliance KPIs",
        "Lack of automated governance and audit controls",
      ],
      quoteImage: asset("/assets/images/pms/quote-image.jpg", 404, 81),
      quoteTitle: "Purpose-Built Automation Closes the Execution Gap",
      quoteText:
        "Organizations moving to governed digital platforms achieve **faster compliance and scalable growth**.",
    }),
  },
  {
    type: "clientLogos",
    label: "Client Logo Strip",
    category: "Value & Proof",
    description: "Auto-scrolling marquee of logos managed from the shared Client Logos collection.",
    create: (id) => ({
      id,
      type: "clientLogos",
      eyebrow: "Trusted By Our Prestigious Clients",
      heading: "Serving businesses across the globe",
    }),
  },
  {
    type: "logoRow",
    label: "Trusted Logo Row",
    category: "Value & Proof",
    description: "Static curated logo bar ideal for product and industry social proof.",
    create: (id) => ({
      id,
      type: "logoRow",
      title: "Trusted By:",
      logos: [
        asset("/assets/images/touchless-images/trusted-img1.png", 580, 87),
        asset("/assets/images/touchless-images/trusted-img2.png", 395, 81),
        asset("/assets/images/touchless-images/trusted-img4.png", 240, 40),
      ],
    }),
  },
  {
    type: "clientGrid",
    label: "Clients & Partners Grid",
    category: "Value & Proof",
    description: "Multi-column showcase cards with hover logos, organization names, and bios.",
    create: (id) => ({
      id,
      type: "clientGrid",
      heading: "Organizations we build with",
      clients: [
        {
          logo: asset("/assets/images/client-and-partners/client-01.png", 193, 38),
          hoverLogo: asset("/assets/images/client-and-partners/client-01-w.png", 193, 38),
          name: "DIFC - Dubai International Financial Centre",
          text: "Leading international financial hub in the Middle East, Africa, and South Asia.",
        },
        {
          logo: asset("/assets/images/client-and-partners/lseg.png", 934, 248),
          hoverLogo: asset("/assets/images/client-and-partners/lseg-w.png", 934, 248),
          size: { width: 150, height: 40 },
          name: "LSEG",
          text: "Global financial markets infrastructure and data provider.",
        },
        {
          logo: asset("/assets/images/client-and-partners/client-03.png", 160, 40),
          hoverLogo: asset("/assets/images/client-and-partners/client-03-w.png", 152, 38),
          name: "New Era",
          text: "Enterprise AI systems moving government and corporate teams from PoC to production.",
        },
      ],
    }),
  },

  // ---------- 3. Grids & Deliverables ----------
  {
    type: "practices",
    label: "Highlighted Practices",
    category: "Grids & Deliverables",
    description: "Asymmetric bento photo grid highlighting featured practices and product links.",
    create: (id) => ({
      id,
      type: "practices",
      heading: "Some Of Our Highlighted Practices",
      items: [
        {
          image: asset("/assets/images/featured-services/highlighted-practices-img1.jpg", 596, 330),
          title: "AI Based \nDevelopment",
        },
        {
          image: asset("/assets/images/featured-services/highlighted-practices-img3.jpg", 345, 330),
          title: "Software\n Development",
        },
        {
          image: asset("/assets/images/featured-services/highlighted-practices-img2.jpg", 351, 330),
          title: "Salesforce\n Implementation",
        },
        {
          image: asset("/assets/images/featured-services/highlighted-practices-img4.jpg", 596, 330),
          title: "Design Studio - \nExperience Farms",
        },
      ],
    }),
  },
  {
    type: "moduleCards",
    label: "Module / Capability Cards",
    category: "Grids & Deliverables",
    description: "3-column dark-accent capability cards for key deliverables or product modules.",
    create: (id) => ({
      id,
      type: "moduleCards",
      anchor: "capabilities",
      eyebrow: "Key Deliverables",
      heading: "Core modules engineered for rapid enterprise adoption",
      cards: [
        {
          title: "Discovery & Solution\n Architecture",
          text: "Domain modeling, integration blueprints, and phased delivery roadmaps aligned to KPIs.",
        },
        {
          title: "Agile Engineering &\n Platform Build",
          text: "Iterative sprints delivering production-grade web, mobile, and backend services.",
        },
        {
          title: "QA Automation &\n Managed Rollout",
          text: "Continuous testing, security hardening, and post-launch operational observability.",
        },
      ],
    }),
  },
  {
    type: "challengeCards",
    label: "Challenge Cards",
    category: "Grids & Deliverables",
    description:
      "Icon-led 4-card grid addressing industry pain points and solution differentiators.",
    create: (id) => ({
      id,
      type: "challengeCards",
      eyebrow: "Key Challenges We Solve",
      cards: [
        {
          icon: asset("/assets/images/touchless-images/icon-challanges1.png", 64, 64),
          title: "Complex Integrations",
          text: "Unify legacy core systems with modern APIs and event-driven middleware.",
        },
        {
          icon: asset("/assets/images/touchless-images/icon-challanges2.png", 64, 64),
          title: "User Experience",
          text: "Deliver frictionless digital journeys with **intuitive, mobile-first interfaces**.",
        },
        {
          icon: asset("/assets/images/touchless-images/icon-challanges3.png", 64, 64),
          title: "Scalability & Speed",
          text: "Cloud-native architectures built to handle high transaction volumes reliably.",
        },
        {
          icon: asset("/assets/images/touchless-images/icon-challanges4.png", 64, 64),
          title: "Predictable Delivery",
          text: "Transparent agile governance optimizing **time-to-value and total cost of ownership**.",
        },
      ],
    }),
  },
  {
    type: "coreBenefits",
    label: "Core Benefits Bento",
    category: "Grids & Deliverables",
    description:
      "Rich multi-row bento grid combining illustrated feature cards and half-width tiles.",
    create: (id) => ({
      id,
      type: "coreBenefits",
      anchor: "core",
      eyebrow: "Core Capabilities And Operational Benefits",
      heading: "Bringing **Structure, Automation,** and **Governance** across the full lifecycle",
      text: "Controlled operations, automated calculations, and transparent oversight in a single governed platform.",
      boxes: [
        {
          column: "col-sm-7",
          boxClass: "pmsBox-1",
          image: asset("/assets/images/pms/pms-img1.png", 290, 253),
          title: "Standards & Policy\nCompliance",
          paragraphs: [
            "Engineered to satisfy rigorous financial and industry governance frameworks out of the box.",
          ],
        },
        {
          column: "col-sm-5",
          boxClass: "pmsBox-2",
          image: asset("/assets/images/pms/pms-img2.png", 595, 309),
          title: "Regulatory Controls",
          paragraphs: [
            "Automated validation rules and audit trails mitigate operational risk across jurisdictions.",
          ],
        },
      ],
      halfBoxes: [
        {
          column: "col-sm-6",
          boxClass: "pmsHalfBoxArea",
          image: asset("/assets/images/pms/pms-img15.png", 720, 238),
          title: "Controlled Adjustments",
          paragraphs: ["Maker-checker workflows with complete historical traceability."],
        },
        {
          column: "col-sm-6",
          boxClass: "pmsHalfBoxArea halfSecondBox",
          image: asset("/assets/images/pms/pms-img16.png", 722, 238),
          title: "Executive Dashboards",
          paragraphs: ["Real-time visual analytics supporting faster strategic decisions."],
        },
      ],
    }),
  },
  {
    type: "idcServices",
    label: "Deliverables & Architecture",
    category: "Grids & Deliverables",
    description: "4-icon service deliverable row above a wide architecture or workflow graphic.",
    create: (id) => ({
      id,
      type: "idcServices",
      anchor: "services",
      eyebrow: "Services Provided",
      items: [
        {
          icon: asset("/assets/images/idc-service-icon1.png", 512, 512),
          label: "Software \nDevelopment",
        },
        {
          icon: asset("/assets/images/idc-service-icon2.png", 512, 461),
          label: "Admin Control \nDevelopment",
        },
        {
          icon: asset("/assets/images/idc-service-icon3.png", 512, 512),
          label: "Integration & \nTesting",
        },
        {
          icon: asset("/assets/images/idc-service-icon4.png", 512, 512),
          label: "User Guide & \nTech Docs",
        },
      ],
      image: asset("/assets/images/idc-services.png", 1697, 329),
    }),
  },
  {
    type: "fingerprintFeatures",
    label: "Biometric Feature Split",
    category: "Grids & Deliverables",
    description: "Left device visual paired with grouped icon feature lists on the right.",
    create: (id) => ({
      id,
      type: "fingerprintFeatures",
      image: asset("/assets/images/touchless-images/finger-print.png", 491, 774),
      eyebrow: "Mobile SDK Capabilities",
      heading: "Seamless verification inside your mobile app",
      text: "Onboard new customers rapidly with AI-assisted capture and real-time validation.",
      groups: [
        {
          title: "Features Include",
          items: [
            {
              icon: asset("/assets/images/touchless-images/finger-print-icon1.png", 40, 40),
              label: "Easy SDK",
            },
            {
              icon: asset("/assets/images/touchless-images/finger-print-icon3.png", 40, 40),
              label: "Fast & Reliable\n Capture",
            },
            {
              icon: asset("/assets/images/touchless-images/finger-print-icon4.png", 40, 40),
              label: "iOS & Android\n Support",
            },
          ],
        },
      ],
    }),
  },
  {
    type: "faceFeatures",
    label: "Verification Feature Split",
    category: "Grids & Deliverables",
    description: "Split feature section with product visual and icon bullet list.",
    create: (id) => ({
      id,
      type: "faceFeatures",
      image: asset("/assets/images/touchless-images/face-lock.png", 532, 370),
      eyebrow: "AI Verification Module",
      heading: "Intelligent authentication & dynamic liveness",
      text: "Combine real-time liveness detection with high-accuracy identity matching via an embeddable SDK.",
      listTitle: "Key Capabilities",
      items: [
        {
          icon: asset("/assets/images/touchless-images/face-icon01.png", 40, 40),
          label: "AI-Powered\n Recognition",
        },
        {
          icon: asset("/assets/images/touchless-images/face-icon02.png", 40, 40),
          label: "iOS & Android\n Integration",
        },
        {
          icon: asset("/assets/images/touchless-images/face-icon03.png", 40, 40),
          label: "Dynamic Liveness\n Checking",
        },
      ],
    }),
  },
  {
    type: "ocrFeatures",
    label: "OCR & Data Flow Split",
    category: "Grids & Deliverables",
    description: "Feature + technical specifications split followed by a full-width flow diagram.",
    create: (id) => ({
      id,
      type: "ocrFeatures",
      eyebrow: "Automated Document Intelligence",
      heading: "Smart ID data extraction in real time",
      text: "Extract structured fields automatically from identity documents with high precision.",
      image: asset("/assets/images/touchless-images/mobile-cnic.png", 445, 207),
      features: {
        title: "Functional Features",
        items: [
          {
            icon: asset("/assets/images/touchless-images/ocr-icon1.png", 40, 40),
            label: "Drop-in SDK\n Integration",
          },
          {
            icon: asset("/assets/images/touchless-images/ocr-icon2.png", 40, 40),
            label: "Real-time Field\n Extraction",
          },
        ],
      },
      technical: {
        title: "Technical Aspects",
        items: [
          {
            icon: asset("/assets/images/touchless-images/tech-img1.png", 40, 40),
            label: "AI Image\n Pre-Processing",
          },
          {
            icon: asset("/assets/images/touchless-images/tech-img5.png", 40, 40),
            label: "Complete SDK\n Documentation",
          },
        ],
      },
      flowTitle: "End-to-End Processing Flow",
      flowImage: asset("/assets/images/touchless-images/data-flow.png", 1193, 315),
    }),
  },

  // ---------- 4. Process & FAQs ----------
  {
    type: "serviceTabs",
    label: "Interactive Service Tabs",
    category: "Process & FAQs",
    description: "Tabbed practice switcher showcasing service streams and deliverable pills.",
    create: (id) => ({
      id,
      type: "serviceTabs",
      heading: "Tailored technology solutions for every business need",
      tabs: [
        {
          key: "tab1",
          label: "Software Development",
          icon: asset("/assets/images/bor-tab-icon1.png", 24, 24),
          activeIcon: asset("/assets/images/bor-tab-icon1-color.png", 24, 27),
          heading: "Digital innovation & custom software engineering",
          text: "Scalable web, mobile, AI, and fintech platforms engineered for seamless integration.",
          itemIcon: asset("/uploads/2026/05/tab-icon1.svg", 19, 21),
          itemTag: "span",
          items: [
            "Product & Platform Development",
            "Web & Mobile Applications",
            "AI Use Case Engineering",
            "Cloud & Infrastructure",
          ],
        },
        {
          key: "tab2",
          label: "Platform Implementation",
          icon: asset("/assets/images/bor-tab-icon2.png", 24, 32),
          activeIcon: asset("/assets/images/bor-tab-icon2-color.png", 24, 27),
          heading: "Enterprise CRM, ERP & cloud platform implementations",
          text: "Customize and deploy leading enterprise platforms to boost operational productivity.",
          itemIcon: asset("/uploads/2026/05/tab-icon2.svg", 19, 21),
          itemTag: "a",
          items: ["Salesforce Implementation", "Odoo ERP Solutions", "MS Dynamics", "DevOps"],
        },
      ],
    }),
  },
  {
    type: "serviceAccordion",
    label: "Service Tracks Accordion",
    category: "Process & FAQs",
    description: "Two-column sticky summary paired with expandable execution track accordions.",
    create: (id) => ({
      id,
      type: "serviceAccordion",
      heading: "Tailored execution across technology, platforms, and teams",
      text: "End-to-end delivery across custom engineering, enterprise platforms, and dedicated specialist squads.",
      items: [
        {
          icon: asset("/assets/images/bor-tab-icon1.png", 24, 24),
          title: "Technology Development",
          summary: "Building Future-Ready Solutions Through Innovation And Engineering.",
          points: [
            "Application Development",
            "AI Applications",
            "Fintech Platforms",
            "Cloud & DevOps",
          ],
        },
        {
          icon: asset("/assets/images/bor-tab-icon2.png", 24, 32),
          title: "Platform Implementations",
          summary: "Optimizing operations with seamless enterprise integrations.",
          points: ["Salesforce", "Odoo ERP", "MS Dynamics", "Drupal & Low-Code"],
        },
      ],
    }),
  },
  {
    type: "whyWork",
    label: "Value Pillars & Accordion",
    category: "Process & FAQs",
    description:
      "Narrative differentiation block with bold highlights and expandable audience items.",
    create: (id) => ({
      id,
      type: "whyWork",
      eyebrow: "Why Partner with Jami Partners",
      heading:
        "Combining our **360-degree engineering** discipline with high-ownership teams to deliver **measurable execution value**.",
      text: "We apply proven architecture standards, transparent sprint governance, and domain-aligned specialists from discovery to production.",
      accordionTitle: "Who We Serve",
      items: [
        {
          title: "Enterprises",
          points: [
            "Accelerate modernization without inflating fixed overhead",
            "Dedicated software factory & integration squads",
          ],
        },
        {
          title: "Startups & Scaleups",
          points: [
            "Rapid MVP-to-scale product engineering",
            "Phased roadmap execution aligned with growth milestones",
          ],
        },
      ],
    }),
  },
  {
    type: "purpose",
    label: "Purpose & Capability Grid",
    category: "Process & FAQs",
    description: "Split overview narrative + product screenshot above an icon capability matrix.",
    create: (id) => ({
      id,
      type: "purpose",
      anchor: "overview",
      eyebrow: "Purpose-Built Governance & Scale",
      heading:
        "An end-to-end system bringing **Structure, Automation, and Control** to critical workflows",
      text: "Replace disconnected manual tools with automated workflows, controlled approvals, and real-time operational visibility.",
      image: asset("/assets/images/pms/purpose-image.png", 655, 491),
      items: [
        {
          icon: asset("/assets/images/pms/purpose-icon1.png", 56, 56),
          label: "Reconciliation Controls",
        },
        {
          icon: asset("/assets/images/pms/purpose-icon2.png", 64, 64),
          label: "Interactive Dashboard",
        },
        {
          icon: asset("/assets/images/pms/purpose-icon4.png", 64, 64),
          label: "Compliance Engine",
        },
        {
          icon: asset("/assets/images/pms/purpose-icon6.png", 64, 64),
          label: "Automated Distribution",
        },
      ],
    }),
  },

  // ---------- 5. Editorial & Team ----------
  {
    type: "caseStudies",
    label: "Success Stories Carousel",
    category: "Editorial & Team",
    description: "Client case studies slider powered by the shared Case Studies collection.",
    create: (id) => ({
      id,
      type: "caseStudies",
      heading: "Success Stories That Speak for Themselves",
    }),
  },
  {
    type: "storyValues",
    label: "Our Story & Values",
    category: "Editorial & Team",
    description: "Editorial narrative block paired with a 3-pillar core values showcase card.",
    create: (id) => ({
      id,
      type: "storyValues",
      eyebrow: "Executive Summary",
      heading:
        "Transforming ambitious technology roadmaps into dependable production systems across global markets.",
      text: "Our multidisciplinary teams partner closely with business and engineering stakeholders to deliver lasting operational value.",
      valuesTitle: "Core Pillars",
      values: [
        {
          icon: asset("/assets/images/about-green-icon1-w.png", 28, 28),
          title: "Passion",
          text: "Curiosity and commitment to solving complex engineering challenges.",
        },
        {
          icon: asset("/assets/images/about-green-icon2-w.png", 32, 32),
          title: "Partnership",
          text: "Working as one integrated team with transparent communication.",
        },
        {
          icon: asset("/assets/images/about-green-icon3-w.png", 32, 32),
          title: "Performance",
          text: "Accountable execution focused on measurable business outcomes.",
        },
      ],
    }),
  },
  {
    type: "principles",
    label: "Principles 3-Column Grid",
    category: "Editorial & Team",
    description: "3-column cultural or architectural principles matrix with SVG icons.",
    create: (id) => ({
      id,
      type: "principles",
      eyebrow: "Guiding Principles",
      heading: "Standards that shape how we engineer and collaborate",
      columns: [
        [
          {
            icon: asset("/assets/images/about/image-1.svg", 40, 40),
            title: "Productivity",
            text: "Our productivity makes a measurable difference.",
          },
          {
            icon: asset("/assets/images/about/image-2.svg", 40, 40),
            title: "Effectiveness",
            text: "Focus on real outcomes, not ceremony.",
          },
        ],
        [
          {
            icon: asset("/assets/images/about/image-4.svg", 40, 40),
            title: "Growth",
            text: "Continuous improvement across teams and systems.",
          },
          {
            icon: asset("/assets/images/about/image-5.svg", 40, 40),
            title: "Partnership",
            text: "Shared ownership with every stakeholder.",
          },
        ],
        [
          {
            icon: asset("/assets/images/about/image-7.svg", 40, 40),
            title: "Performance",
            text: "Dependable delivery is our baseline.",
          },
          {
            icon: asset("/assets/images/about/image-9.svg", 40, 40),
            title: "End User",
            text: "Never lose sight of the people using the software.",
          },
        ],
      ],
    }),
  },
  {
    type: "beliefs",
    label: "Shared Beliefs Grid",
    category: "Editorial & Team",
    description: "Compact multi-card beliefs or key takeaways grid.",
    create: (id) => ({
      id,
      type: "beliefs",
      eyebrow: "Key Takeaways",
      items: [
        {
          title: "Standardize to Scale",
          text: "Repeatable engineering patterns accelerate growth.",
        },
        { title: "User-First Design", text: "Every workflow starts with end-user clarity." },
        { title: "Outcome Driven", text: "Measure delivery by real business adoption." },
        { title: "Continuous Learning", text: "Adapt rapidly as technologies evolve." },
      ],
    }),
  },
  {
    type: "partnersNetwork",
    label: "Partners Network",
    category: "Editorial & Team",
    description: "Ecosystem spotlight with partner CTA modal trigger, secondary link, and graphic.",
    create: (id) => ({
      id,
      type: "partnersNetwork",
      eyebrow: "A Global Network",
      heading: "Partnerships strengthening our offerings",
      text: "Our partner ecosystem expands our depth across enterprise platforms, cloud infrastructure, and specialized industry verticals.",
      partnerButtonLabel: "Become A Partner",
      learnMore: { label: "Learn More", href: "/clients-and-partners" },
      image: asset("/assets/images/partners.png", 534, 350),
    }),
  },
  {
    type: "joinTeam",
    label: "Join Our Team",
    category: "Editorial & Team",
    description: "Culture and careers banner with side team photo and application modal trigger.",
    create: (id) => ({
      id,
      type: "joinTeam",
      eyebrow: "Join Our Team — Shape The Future With Us",
      heading:
        "We are a growing team of professionals building technology for our clients with passion, focus, and collaboration",
      text: "We take pride in a culture driven by ownership, craftsmanship, and global collaboration.",
      buttonLabel: "Join The Team",
    }),
  },
  {
    type: "imageBlock",
    label: "Visual Diagram Block",
    category: "Editorial & Team",
    description:
      "Centered section eyebrow and full-width architecture diagram or showcase graphic.",
    create: (id) => ({
      id,
      type: "imageBlock",
      className: "verificationSec",
      eyebrow: "Solution Architecture & Workflow",
      image: asset("/assets/images/touchless-images/steps.png", 1277, 394),
    }),
  },

  {
    type: "serviceWhyPillars",
    label: "Why Jami Partners",
    category: "Value & Proof",
    description: "Centered header with a 3-column value pillars grid and customizable SVG icons.",
    create: (id) => ({
      id,
      type: "serviceWhyPillars",
      anchor: "why-jami-partners",
      eyebrow: "Your Partner for Enterprise-Grade Product Development",
      heading: "Engineering Excellence, Strategic Alignment, and Scalable Execution",
      pillars: [
        {
          icon: asset("/images/services/product-platform/why-1-architecture.svg", 40, 40),
          title: "Future-Ready Architecture",
          text: "We build modular, extensible platforms designed to evolve and scale seamlessly with your growing business demands.",
        },
        {
          icon: asset("/images/services/product-platform/why-2-speed.svg", 29, 40),
          title: "Accelerated Time-to-Market",
          text: "Our agile execution models ensure rapid prototyping, testing, and deployment without compromising on quality.",
        },
        {
          icon: asset("/images/services/product-platform/why-3-domain.svg", 39, 39),
          title: "Cross-Domain Expertise",
          text: "We leverage deep industry knowledge to design products that solve specific business challenges across enterprise sectors.",
        },
      ],
    }),
  },
  {
    type: "serviceChallenges",
    label: "Challenges & Solutions",
    category: "Value & Proof",
    description:
      "Two-column challenge vs. solution comparison cards paired with a 4-column benefits strip.",
    create: (id) => ({
      id,
      type: "serviceChallenges",
      anchor: "challenges-we-solve",
      eyebrow: "Overcoming Platform Development Bottlenecks",
      heading: "We Eliminate the Roadblocks Between Your Vision and Execution",
      challengesTitle: "The Challenge We Solve",
      challenges: [
        {
          title: "Fragmented System Architecture",
          text: "Disconnected legacy systems that slow down innovation and limit overall operational efficiency.",
        },
        {
          title: "Poor Scalability",
          text: "Products that fail or degrade in performance under increasing user loads or expanding market demands.",
        },
      ],
      solutionsTitle: "How We Solve It",
      solutions: [
        {
          title: "Unified Platform Engineering",
          text: "Consolidating disparate systems into a cohesive, centralized, and highly efficient digital ecosystem.",
        },
        {
          title: "Cloud-Native Scalability",
          text: "Leveraging modern cloud infrastructure to ensure your platform handles exponential growth seamlessly.",
        },
      ],
      benefitIcon: asset("/images/services/product-platform/benefit-check.svg", 26, 28),
      benefits: [
        {
          title: "Market-Ready Innovation",
          text: "Rapidly deploy competitive, feature-rich products that resonate with your target audience.",
        },
        {
          title: "Seamless Interoperability",
          text: "Platforms designed to integrate flawlessly with your existing enterprise tools and APIs.",
        },
      ],
    }),
  },
  {
    type: "serviceCapabilities",
    label: "Core Capabilities",
    category: "Grids & Deliverables",
    description: "Gradient blue capabilities showcase with dynamic add/delete capability cards.",
    create: (id) => ({
      id,
      type: "serviceCapabilities",
      anchor: "core-capabilities",
      eyebrow: "End-to-End Product & Platform Development Services",
      heading: "Building Scalable, High-Performance Platforms for Enterprise Growth",
      tagline: "Innovate.\nIntegrate.\nScale.",
      caption: "The Services That\nDrive Your Success",
      items: [
        {
          title: "SaaS Product Development",
          text: "We engineer secure, multi-tenant SaaS platforms equipped with automated billing, user management, and seamless scalability.",
        },
        {
          title: "Custom Enterprise Platforms",
          text: "Custom-built, large-scale enterprise solutions designed to automate complex workflows and unify data.",
        },
        {
          title: "API & Microservices Architecture",
          text: "We decouple monolithic systems into agile microservices for faster updates and seamless third-party integrations.",
        },
      ],
    }),
  },
  {
    type: "serviceBestPractices",
    label: "Best Practices",
    category: "Grids & Deliverables",
    description: "Split engineering practices grid with replaceable showcase photography.",
    create: (id) => ({
      id,
      type: "serviceBestPractices",
      anchor: "best-practices",
      eyebrow: "Engineering Best Practices for Platform Success",
      heading: "Built for Resilience, Scalability, and Uninterrupted Performance",
      image: asset("/images/services/product-platform/best-practices.png", 4000, 2666),
      itemIcon: asset("/images/services/product-platform/practice-check.svg", 26, 31),
      items: [
        {
          title: "Microservices Architecture",
          text: "Breaking down complex systems into manageable, independent services for faster updates and resilient scaling.",
        },
        {
          title: "Automated CI/CD Pipelines",
          text: "Streamlining code integration, automated testing, and deployment to ensure rapid, error-free software releases.",
        },
      ],
    }),
  },
  {
    type: "serviceProcess",
    label: "Our Approach",
    category: "Process & FAQs",
    description:
      "3-step vertical delivery timeline with elevated icons, CTA button, and team photo.",
    create: (id) => ({
      id,
      type: "serviceProcess",
      anchor: "our-approach",
      eyebrow: "Three Steps to a Market-Leading Product",
      heading: "Strategy, Engineering, and Continuous Evolution",
      image: asset("/images/services/product-platform/approach-team.png", 2752, 1536),
      buttonLabel: "Schedule a Call",
      steps: [
        {
          icon: asset("/images/services/product-platform/step-1-discover.svg", 28, 28),
          title: "1. Discover & Architect",
          text: "Define business goals, technical architecture, and a clear product roadmap aligned with growth targets.",
        },
        {
          icon: asset("/images/services/product-platform/step-2-engineer.svg", 28, 25),
          title: "2. Engineer & Validate",
          text: "Build iteratively in agile sprints with rigorous QA, API integration, and security validation.",
        },
        {
          icon: asset("/images/services/product-platform/step-3-deploy.svg", 28, 25),
          title: "3. Deploy & Optimize",
          text: "Launch seamlessly into production, monitor live metrics, and continuously evolve features with user data.",
        },
      ],
    }),
  },
  {
    type: "serviceFaqs",
    label: "FAQs Accordion",
    category: "Process & FAQs",
    description: "Single-question expandable FAQ accordion with add/delete support.",
    create: (id) => ({
      id,
      type: "serviceFaqs",
      anchor: "faqs",
      heading: "FAQs",
      items: [
        {
          question: "How Do You Ensure the Platform Can Scale as Our User Base Grows?",
          answer:
            "We utilize cloud-native architectures, microservices, and load-tested databases to ensure your platform handles increased traffic without performance degradation.",
        },
        {
          question: "Do You Provide Post-Launch Support and Maintenance?",
          answer:
            "Yes. We offer ongoing monitoring, performance optimization, security patching, and feature evolution to secure long-term platform reliability.",
        },
      ],
    }),
  },
  {
    type: "serviceCtaBanner",
    label: "Service CTA Banner",
    category: "CTAs & Forms",
    description: "Dark charcoal mid-page CTA strip with replaceable image thumbnail and button.",
    create: (id) => ({
      id,
      type: "serviceCtaBanner",
      image: asset("/images/services/product-platform/cta-thumb.png", 4096, 2731),
      heading: "Build Scalable Products That Drive Business Value with Jami Partners.",
      buttonLabel: "Lets Get Started",
    }),
  },
  {
    type: "serviceSubServices",
    label: "Sub-Services Grid",
    category: "Grids & Deliverables",
    description:
      "Category intro header paired with a 3-column add/remove sub-services showcase grid.",
    create: (id) => ({
      id,
      type: "serviceSubServices",
      anchor: "sub-services",
      categoryIcon: asset("/images/services/software-development/category-icon.svg", 46, 46),
      categoryName: "Software\nDevelopment",
      eyebrow: "Innovate, Build, and Scale with Custom Technology Solutions",
      heading: "Digital Innovation & Technology Development Services For Scalable\nBusiness Growth",
      text: "We develop scalable digital solutions, from AI-powered applications to fintech platforms, ensuring seamless integrations and user-centric designs.",
      items: [
        {
          title: "Product/Platform Development",
          text: "Custom software solutions for enterprise, cloud, and SaaS applications, ensuring security, scalability, and performance.",
          linkLabel: "Learn More",
          href: "/services/product-platform-development",
        },
        {
          title: "Web & Mobile App Development",
          text: "Native and cross-platform mobile apps for iOS & Android, focusing on performance, UX, and security.",
          linkLabel: "Learn More",
          href: "/services",
        },
        {
          title: "AI Use Case Development",
          text: "AI-driven solutions, including machine learning, NLP, and automation to optimize operations and decision-making.",
          linkLabel: "Learn More",
          href: "/services",
        },
      ],
    }),
  },
  {
    type: "serviceCategoryGradient",
    label: "Category Gradient & Challenges",
    category: "Value & Proof",
    description:
      "Editable service-category gradient banner paired with highlights and Challenge/Solution card.",
    create: (id) => ({
      id,
      type: "serviceCategoryGradient",
      anchor: "challenges-we-solve",
      gradientTheme: "software-blue",
      eyebrow: "Bridging the Gap Between Ideas & Execution",
      heading: "Building Scalable,\nHigh-Performance\nDigital Solutions That\nDrives Growth",
      highlightIcon: asset("/images/services/software-development/gradient-check.svg", 26, 26),
      highlights: ["Custom-Built & Scalable", "AI & Automation-Powered", "User-Centric & Secure"],
      challengesTitle: "The Challenge We Solve",
      challenges: [
        {
          title: "Slow Development Cycles",
          text: "Inefficient execution leading to delays and missed opportunities.",
        },
        {
          title: "Lack of Scalability",
          text: "Systems that fail to support business growth and expansion.",
        },
      ],
      solutionsTitle: "How We Solve It",
      solutions: [
        {
          title: "Agile Development & Rapid Deployment",
          text: "Delivering solutions with speed and precision.",
        },
        {
          title: "Future-Ready Architectures",
          text: "Scalable and modular platforms that grow with your business.",
        },
      ],
    }),
  },
  {
    type: "serviceExecutionModels",
    label: "Execution Models",
    category: "Process & FAQs",
    description:
      "Side-by-side delivery model cards with photo headers, dark overlay scrim, benefits, and tags.",
    create: (id) => ({
      id,
      type: "serviceExecutionModels",
      anchor: "execution-models",
      eyebrow: "Execution Models Tailored for Your Digital Success",
      heading: "Structured or Scalable — Choose the\nRight Path for Your Development Needs",
      models: [
        {
          image: asset("/images/services/software-development/model-focused.png", 4096, 2731),
          title: "Focused\nExecution",
          subtitle: "One-time application development, MVP builds,\nand feature enhancements.",
          intro:
            "When you need a high-impact solution within a fixed scope, our Focused Execution Model ensures precision, predictability, and timely delivery.",
          benefitsTitle: "Key Benefits",
          benefits: [
            {
              title: "Fixed Scope & Timelines:",
              text: "Clear milestones ensure predictable results.",
            },
          ],
          bestForTitle: "Best For",
          bestFor: ["Enterprise Web & Mobile Applications", "MVP & Prototype Development"],
          footerPrompt: "Need a structured,\nhigh-impact solution?",
          buttonLabel: "Let’s build it together",
        },
        {
          image: asset("/images/services/software-development/model-adaptive.png", 4096, 2731),
          title: "Adaptive\nGrowth",
          subtitle: "AI-driven platforms, SaaS products,\nand enterprise-scale development.",
          intro:
            "When technology needs to evolve continuously, our Adaptive Growth Model provides the flexibility to scale and innovate without limitations.",
          benefitsTitle: "Key Benefits",
          benefits: [
            {
              title: "Scalable Development Teams:",
              text: "Expand resources as your project evolves.",
            },
          ],
          bestForTitle: "Best For",
          bestFor: ["Scalable SaaS & AI-Driven Platforms", "Continuous Application Development"],
          footerPrompt: "Looking for a long-term\nexecution partner?",
          buttonLabel: "Let’s scale together",
        },
      ],
    }),
  },
  {
    type: "serviceSplitCta",
    label: "Split Feature CTA",
    category: "CTAs & Forms",
    description:
      "Rounded split CTA card with left replaceable image and right copy + green CTA button.",
    create: (id) => ({
      id,
      type: "serviceSplitCta",
      image: asset("/images/services/software-development/split-cta.png", 1380, 920),
      eyebrow: "Turn Challenges into Scalable Digital Solutions",
      heading: "Let’s Build Technology That Grows with Your Business",
      text: "Struggling with slow development, scalability, or security? Our expert-driven approach ensures future-ready, high-performance applications tailored to your needs.",
      buttonLabel: "Start Your Project Today",
    }),
  },
  {
    type: "serviceStrategyBanner",
    label: "Strategy Email Banner",
    category: "CTAs & Forms",
    description: "Dark full-width banner with inline business email capture and full-bleed photo.",
    create: (id) => ({
      id,
      type: "serviceStrategyBanner",
      eyebrow: "From Concept to Scalable Digital Excellence",
      heading: "Let’s Build Technology That Powers Your Business Growth",
      text: "Whether you need a structured development approach or continuous product evolution, we ensure seamless execution that meets your goals.",
      emailPlaceholder: "Business email",
      buttonLabel: "Schedule A Strategy Call",
      image: asset("/images/services/software-development/strategy-cta.png", 1380, 920),
    }),
  },
  // ---------- 6. CTAs & Forms ----------
  {
    type: "cta",
    label: "Call to Action Strip",
    category: "CTAs & Forms",
    description: "High-contrast dark prompt bar with popup consultation trigger.",
    create: (id) => ({
      id,
      type: "cta",
      text: "What are your technology challenges right now?",
      buttonLabel: "Let's Collaborate",
    }),
  },
  {
    type: "focusBanner",
    label: "Strategy Callout Banner",
    category: "CTAs & Forms",
    description: "Full-bleed background banner with floating glass/card callout and action button.",
    create: (id) => ({
      id,
      type: "focusBanner",
      background: "/uploads/2026/09/focused-img-client-partners.jpg",
      heading: "Let’s define the right execution strategy together",
      text: "Not sure which delivery model fits your roadmap?\nLet’s align on scope, architecture, and milestones.",
      button: { label: "Schedule A Strategy Call", popup: "general" },
    }),
  },
  {
    type: "contactBlock",
    label: "Partner Contact Form",
    category: "CTAs & Forms",
    description:
      "Standard bottom-of-page lead capture section with heading, badge, and enquiry form.",
    create: (id) => ({
      id,
      type: "contactBlock",
      heading: "Partner With Us For \nYour Next Big Move",
      text: "We believe in turning ideas into reality and we're ready to join your journey. Reach out to us and let's start discussing your project.",
      image: asset("/assets/images/form-logo.png", 105, 107),
      submitLabel: "Send Request",
    }),
  },
  {
    type: "contactPageForm",
    label: "Headquarters Contact Form",
    category: "CTAs & Forms",
    description: "Full contact page split layout with HQ location details and enquiry form.",
    create: (id) => ({
      id,
      type: "contactPageForm",
      heading: "Have A Project In Mind Or Looking For The Right Technology Partner?",
      text: "Tell us about your goals or digital transformation initiatives. Complete the form and our team will respond promptly.",
      locationTitle: "Headquarters Location",
      address: "DTEC - Dubai Digital Park, Dubai Silicon Oasis, \nDubai, ",
      addressDesktop: "United Arab Emirates",
      addressMobile: "UAE",
      submitLabel: "Send Request",
    }),
  },
];

export function createStarterSection(
  type: string,
  fallbackSchema?: JsonSchema,
): Record<string, unknown> & { id: string; type: string } {
  const id = makeSectionId(type);
  const entry = BLOCK_CATALOG.find((b) => b.type === type);
  if (entry)
    return structuredClone(entry.create(id)) as Record<string, unknown> & {
      id: string;
      type: string;
    };
  if (fallbackSchema) {
    return {
      ...(defaultFor(fallbackSchema) as Record<string, unknown>),
      id,
      type,
    };
  }
  return { id, type };
}

// ---------- Layer tree extraction (matches Step 2 data-pv-object bindings 1:1) ----------

const cleanText = (v: unknown, fallback = ""): string => {
  if (typeof v !== "string") return fallback;
  const trimmed = v.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
  return trimmed ? trimmed.slice(0, 56) : fallback;
};

const fileLabel = (v: unknown, fallback = "Image"): string => {
  if (typeof v === "string" && v.trim()) return v.split("/").pop() || fallback;
  if (v && typeof v === "object") {
    const src = (v as { src?: unknown }).src;
    if (typeof src === "string" && src.trim()) return src.split("/").pop() || fallback;
  }
  return fallback;
};

const asArray = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v)
    ? (v.filter((x) => x && typeof x === "object") as Record<string, unknown>[])
    : [];

/**
 * Returns the ordered inner component nodes of a section matching the exact `data-pv-object`
 * attributes rendered in `apps/web/src/components/sections/*`.
 */
export function extractSectionLayers(section: Record<string, unknown>): LayerNode[] {
  const nodes: LayerNode[] = [];
  const push = (
    objectId: string,
    tag: LayerTag,
    label: string,
    preview: string,
    binding?: LayerBinding,
  ) => {
    nodes.push({
      objectId,
      tag,
      label,
      preview: preview || label,
      ...(binding ? { binding } : {}),
    });
  };

  switch (section.type) {
    case "heroSlider": {
      const slides = asArray(section.slides);
      slides.forEach((slide, i) => {
        const n = i + 1;
        push(`slide-${i}-title`, "H1", `Slide ${n} Heading`, cleanText(slide.title, `Slide ${n}`), {
          arrayItem: { prop: "slides", index: i, subKeys: ["title"] },
        });
        push(`slide-${i}-text`, "B1", `Slide ${n} Copy`, cleanText(slide.text), {
          arrayItem: { prop: "slides", index: i, subKeys: ["text"] },
        });
        push(`slide-${i}-button`, "BTN", `Slide ${n} CTA`, cleanText(slide.buttonLabel, "Button"), {
          arrayItem: { prop: "slides", index: i, subKeys: ["buttonLabel"] },
        });
      });
      break;
    }

    case "introPillars": {
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("subheading", "B1", "Body Copy", cleanText(section.subheading), {
        fieldKeys: ["subheading"],
      });
      asArray(section.pillars).forEach((p, i) => {
        const n = i + 1;
        push(`pillar-${i}`, "CARD", `Pillar ${n} Card`, cleanText(p.title, `Pillar ${n}`), {
          arrayItem: { prop: "pillars", index: i, subKeys: ["icon", "hoverIcon", "title", "text"] },
        });
        push(`pillar-${i}-title`, "H2", `Pillar ${n} Title`, cleanText(p.title), {
          arrayItem: { prop: "pillars", index: i, subKeys: ["title"] },
        });
        push(`pillar-${i}-text`, "B1", `Pillar ${n} Copy`, cleanText(p.text), {
          arrayItem: { prop: "pillars", index: i, subKeys: ["text"] },
        });
      });
      break;
    }

    case "clientLogos": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("slider", "CARD", "Logo Strip", "Shared client logos", {
        fieldKeys: ["slider"],
        showCollection: true,
      });
      break;
    }

    case "practices": {
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      asArray(section.items).forEach((item, i) => {
        const n = i + 1;
        push(`item-${i}`, "CARD", `Practice ${n}`, cleanText(item.title, `Item ${n}`), {
          arrayItem: { prop: "items", index: i, subKeys: ["image", "title", "href", "linkLabel"] },
        });
        push(`item-${i}-image`, "IMG", `Practice ${n} Image`, fileLabel(item.image), {
          arrayItem: { prop: "items", index: i, subKeys: ["image"] },
        });
        push(`item-${i}-title`, "H2", `Practice ${n} Title`, cleanText(item.title), {
          arrayItem: { prop: "items", index: i, subKeys: ["title"] },
        });
      });
      break;
    }

    case "caseStudies": {
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("carousel", "CARD", "Case Studies Carousel", "Shared case studies", {
        showCollection: true,
      });
      break;
    }

    case "cta": {
      push("banner", "CARD", "CTA Strip", cleanText(section.text, "Banner container"), {
        fieldKeys: ["background"],
      });
      push("banner-overlay", "OVL", "Background Overlay", "Image overlay");
      push("text", "H2", "CTA Heading", cleanText(section.text), { fieldKeys: ["text"] });
      push("button", "BTN", "CTA Button", cleanText(section.buttonLabel), {
        fieldKeys: ["buttonLabel"],
      });
      break;
    }

    case "partnersNetwork": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("partnerButton", "BTN", "Primary CTA", cleanText(section.partnerButtonLabel), {
        fieldKeys: ["partnerButtonLabel"],
      });
      const lm = section.learnMore as { label?: unknown } | undefined;
      push("learnMore", "BTN", "Secondary CTA", cleanText(lm?.label, "Learn More"), {
        fieldKeys: ["learnMore"],
      });
      push("image", "IMG", "Partner Graphic", fileLabel(section.image), { fieldKeys: ["image"] });
      break;
    }

    case "joinTeam": {
      push("background-overlay", "OVL", "Background Overlay", "Section background overlay");
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("button", "BTN", "CTA Button", cleanText(section.buttonLabel), {
        fieldKeys: ["buttonLabel"],
      });
      push("photo", "IMG", "Team Photo", fileLabel(section.photo, "Theme photo"), {
        fieldKeys: ["photo"],
      });
      push("photo-overlay", "OVL", "Photo Overlay", "Team photo overlay");
      break;
    }

    case "contactBlock": {
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("image", "IMG", "Insignia", fileLabel(section.image), { fieldKeys: ["image"] });
      push("form", "FORM", "Lead Form", cleanText(section.submitLabel, "Enquiry form"), {
        fieldKeys: ["submitLabel"],
      });
      push("form-fields", "CARD", "Form Fields (2 Col)", "Name, Company, Email, Phone & Project");
      push("form-submit", "BTN", "Submit Button", cleanText(section.submitLabel, "Send Request"), {
        fieldKeys: ["submitLabel"],
      });
      break;
    }

    case "pageBanner": {
      push("background-overlay", "OVL", "Background Overlay", "Banner image overlay");
      const bc = section.breadcrumb as { label?: unknown } | undefined;
      push("breadcrumb", "NOTE", "Breadcrumb", cleanText(bc?.label, "Home / Page"), {
        fieldKeys: ["breadcrumb"],
      });
      if (cleanText(section.eyebrow)) {
        push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      }
      push("title", "H1", "Banner Title", cleanText(section.title), { fieldKeys: ["title"] });
      if (cleanText(section.text)) {
        push("text", "B1", "Banner Copy", cleanText(section.text), { fieldKeys: ["text"] });
      }
      if (cleanText(section.buttonLabel)) {
        push("button", "BTN", "CTA Button", cleanText(section.buttonLabel), {
          fieldKeys: ["buttonLabel"],
        });
      }
      break;
    }

    case "productBanner": {
      push("background-overlay", "OVL", "Background Overlay", "Banner image overlay");
      push("breadcrumb", "NOTE", "Breadcrumb", "Breadcrumb strip", {
        fieldKeys: ["crumbs"],
      });
      if (section.logo) {
        push("logo", "IMG", "Product Logo", fileLabel(section.logo), { fieldKeys: ["logo"] });
      }
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      if (cleanText(section.title)) {
        push("title", "H1", "Banner Title", cleanText(section.title), { fieldKeys: ["title"] });
      }
      push("byline", "NOTE", "Byline", cleanText(section.byline), { fieldKeys: ["byline"] });
      break;
    }

    case "productNav": {
      const items = asArray(section.items);
      push("nav", "NOTE", "Section Nav", `${items.length} jump links`, { fieldKeys: ["items"] });
      items.forEach((item, i) => {
        push(`item-${i}`, "BTN", `Nav Link ${i + 1}`, cleanText(item.label), {
          arrayItem: { prop: "items", index: i, subKeys: ["label", "target"] },
        });
      });
      break;
    }

    case "serviceTabs": {
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("tabsNav", "CARD", "Tab List", "Service track tabs", { fieldKeys: ["tabs"] });
      asArray(section.tabs).forEach((tab, i) => {
        const n = i + 1;
        const tabName = cleanText(tab.label, `Tab ${n}`);
        push(`tab-${i}-nav`, "BTN", `${tabName} Tab`, tabName, {
          arrayItem: { prop: "tabs", index: i, subKeys: ["label", "icon", "activeIcon"] },
        });
        push(`tab-${i}-heading`, "H2", `${tabName} Heading`, cleanText(tab.heading, tabName), {
          arrayItem: { prop: "tabs", index: i, subKeys: ["label", "heading"] },
        });
        push(`tab-${i}-text`, "B1", `${tabName} Copy`, cleanText(tab.text), {
          arrayItem: { prop: "tabs", index: i, subKeys: ["text"] },
        });
        const count = Array.isArray(tab.items) ? tab.items.length : 0;
        push(`tab-${i}-items`, "CARD", `${tabName} Items`, `${count} deliverables`, {
          arrayItem: { prop: "tabs", index: i, subKeys: ["items"] },
        });
      });
      break;
    }

    case "focusBanner": {
      push("background-overlay", "OVL", "Background Overlay", "Banner image overlay");
      const btn = section.button as { label?: unknown } | undefined;
      if (cleanText(section.heading) || cleanText(section.text) || btn) {
        push("card", "CARD", "Info Box", cleanText(section.heading, "Callout card"), {
          fieldKeys: ["heading", "text", "button"],
        });
        if (cleanText(section.heading)) {
          push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
        }
        if (cleanText(section.text)) {
          push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
        }
        if (btn) {
          push("button", "BTN", "CTA Button", cleanText(btn.label, "Action"), {
            fieldKeys: ["button"],
          });
        }
      }
      break;
    }

    case "clientGrid": {
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      asArray(section.clients).forEach((client, i) => {
        const n = i + 1;
        push(`client-${i}`, "CARD", `Client ${n}`, cleanText(client.name, `Client ${n}`), {
          arrayItem: { prop: "clients", index: i, subKeys: ["logo", "hoverLogo", "name", "text"] },
        });
        push(`client-${i}-name`, "H2", `Client ${n} Name`, cleanText(client.name), {
          arrayItem: { prop: "clients", index: i, subKeys: ["name"] },
        });
        push(`client-${i}-text`, "B1", `Client ${n} Copy`, cleanText(client.text), {
          arrayItem: { prop: "clients", index: i, subKeys: ["text"] },
        });
      });
      break;
    }

    case "contactPageForm": {
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Intro Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("locationTitle", "H2", "Location Title", cleanText(section.locationTitle), {
        fieldKeys: ["locationTitle"],
      });
      push("address", "NOTE", "Address", cleanText(section.address), {
        fieldKeys: ["address", "addressDesktop", "addressMobile"],
      });
      push("form", "FORM", "Lead Form", cleanText(section.submitLabel, "Contact form"), {
        fieldKeys: ["submitLabel"],
      });
      break;
    }

    case "storyValues": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Story Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("valuesCard", "CARD", "Values Card", cleanText(section.valuesTitle, "Values"), {
        fieldKeys: ["valuesTitle", "values"],
      });
      push("valuesTitle", "H2", "Values Title", cleanText(section.valuesTitle), {
        fieldKeys: ["valuesTitle"],
      });
      asArray(section.values).forEach((val, i) => {
        const n = i + 1;
        push(`value-${i}`, "CARD", `Value ${n}`, cleanText(val.title), {
          arrayItem: { prop: "values", index: i, subKeys: ["icon", "title", "text"] },
        });
        push(`value-${i}-title`, "H2", `Value ${n} Title`, cleanText(val.title), {
          arrayItem: { prop: "values", index: i, subKeys: ["title"] },
        });
        push(`value-${i}-text`, "B1", `Value ${n} Copy`, cleanText(val.text), {
          arrayItem: { prop: "values", index: i, subKeys: ["text"] },
        });
      });
      break;
    }

    case "beliefs": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      asArray(section.items).forEach((item, i) => {
        const n = i + 1;
        push(`item-${i}`, "CARD", `Belief ${n}`, cleanText(item.title), {
          arrayItem: { prop: "items", index: i, subKeys: ["title", "text"] },
        });
        push(`item-${i}-title`, "H2", `Belief ${n} Title`, cleanText(item.title), {
          arrayItem: { prop: "items", index: i, subKeys: ["title"] },
        });
        push(`item-${i}-text`, "B1", `Belief ${n} Copy`, cleanText(item.text), {
          arrayItem: { prop: "items", index: i, subKeys: ["text"] },
        });
      });
      break;
    }

    case "principles": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      if (Array.isArray(section.columns)) {
        section.columns.forEach((col, c) => {
          asArray(col).forEach((box, i) => {
            push(`box-${c}-${i}`, "CARD", `Principle ${c + 1}.${i + 1}`, cleanText(box.title), {
              nestedArrayItem: {
                prop: "columns",
                outerIndex: c,
                innerIndex: i,
                subKeys: ["icon", "title", "text"],
              },
            });
            push(
              `box-${c}-${i}-title`,
              "H2",
              `Principle ${c + 1}.${i + 1} Title`,
              cleanText(box.title),
              {
                nestedArrayItem: {
                  prop: "columns",
                  outerIndex: c,
                  innerIndex: i,
                  subKeys: ["title"],
                },
              },
            );
            push(
              `box-${c}-${i}-text`,
              "B1",
              `Principle ${c + 1}.${i + 1} Copy`,
              cleanText(box.text),
              {
                nestedArrayItem: {
                  prop: "columns",
                  outerIndex: c,
                  innerIndex: i,
                  subKeys: ["text"],
                },
              },
            );
          });
        });
      }
      break;
    }

    case "whyWork": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("accordion", "CARD", "Accordion", cleanText(section.accordionTitle, "Items"), {
        fieldKeys: ["accordionTitle", "items"],
      });
      push("accordionTitle", "H2", "Accordion Title", cleanText(section.accordionTitle), {
        fieldKeys: ["accordionTitle"],
      });
      asArray(section.items).forEach((item, i) => {
        push(`whyWork-item-${i}`, "CARD", `Item ${i + 1}`, cleanText(item.title), {
          arrayItem: { prop: "items", index: i, subKeys: ["title", "points"] },
        });
      });
      break;
    }

    case "serviceAccordion": {
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("accordion", "CARD", "Accordion", "Service tracks", { fieldKeys: ["items"] });
      asArray(section.items).forEach((item, i) => {
        push(`serviceAccordion-item-${i}`, "CARD", `Track ${i + 1}`, cleanText(item.title), {
          arrayItem: { prop: "items", index: i, subKeys: ["icon", "title", "summary", "points"] },
        });
      });
      break;
    }

    case "productIntro": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      if (section.image) {
        push("image", "IMG", "Product Image", fileLabel(section.image), { fieldKeys: ["image"] });
      }
      asArray(section.features).forEach((feat, i) => {
        const n = i + 1;
        push(`feature-${i}`, "CARD", `Feature ${n}`, cleanText(feat.title), {
          arrayItem: { prop: "features", index: i, subKeys: ["icon", "title", "points"] },
        });
        push(`feature-${i}-title`, "H2", `Feature ${n} Title`, cleanText(feat.title), {
          arrayItem: { prop: "features", index: i, subKeys: ["title"] },
        });
        push(`feature-${i}-points`, "CARD", `Feature ${n} Points`, "Bullet list", {
          arrayItem: { prop: "features", index: i, subKeys: ["points"] },
        });
      });
      if (cleanText(section.note)) {
        push("note", "NOTE", "Helper Note", cleanText(section.note), { fieldKeys: ["note"] });
      }
      break;
    }

    case "logoRow": {
      push("title", "H2", "Row Title", cleanText(section.title), { fieldKeys: ["title"] });
      asArray(section.logos).forEach((logo, i) => {
        push(`logo-${i}`, "IMG", `Logo ${i + 1}`, fileLabel(logo, `Logo ${i + 1}`), {
          fieldKeys: ["logos"],
        });
      });
      break;
    }

    case "moduleCards": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      asArray(section.cards).forEach((card, i) => {
        const n = i + 1;
        push(`card-${i}`, "CARD", `Card ${n}`, cleanText(card.title, `Card ${n}`), {
          arrayItem: { prop: "cards", index: i, subKeys: ["title", "text"] },
        });
        push(`card-${i}-title`, "H2", `Card ${n} Title`, cleanText(card.title), {
          arrayItem: { prop: "cards", index: i, subKeys: ["title"] },
        });
        push(`card-${i}-text`, "B1", `Card ${n} Copy`, cleanText(card.text), {
          arrayItem: { prop: "cards", index: i, subKeys: ["text"] },
        });
      });
      break;
    }

    case "challengeCards": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      asArray(section.cards).forEach((card, i) => {
        const n = i + 1;
        push(`card-${i}`, "CARD", `Challenge ${n}`, cleanText(card.title, `Card ${n}`), {
          arrayItem: { prop: "cards", index: i, subKeys: ["icon", "title", "text", "background"] },
        });
        push(`card-${i}-title`, "H2", `Challenge ${n} Title`, cleanText(card.title), {
          arrayItem: { prop: "cards", index: i, subKeys: ["title"] },
        });
        push(`card-${i}-text`, "B1", `Challenge ${n} Copy`, cleanText(card.text), {
          arrayItem: { prop: "cards", index: i, subKeys: ["text"] },
        });
      });
      break;
    }

    case "fingerprintFeatures": {
      push("image", "IMG", "Feature Image", fileLabel(section.image), { fieldKeys: ["image"] });
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      asArray(section.groups).forEach((grp, i) => {
        const n = i + 1;
        if (cleanText(grp.title)) {
          push(`group-${i}-title`, "H2", `Group ${n} Title`, cleanText(grp.title), {
            arrayItem: { prop: "groups", index: i, subKeys: ["title"] },
          });
        }
        push(`group-${i}-items`, "CARD", `Group ${n} List`, "Feature items", {
          arrayItem: { prop: "groups", index: i, subKeys: ["items"] },
        });
      });
      break;
    }

    case "faceFeatures": {
      push("image", "IMG", "Feature Image", fileLabel(section.image), { fieldKeys: ["image"] });
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("listTitle", "NOTE", "List Title", cleanText(section.listTitle), {
        fieldKeys: ["listTitle"],
      });
      push("items", "CARD", "Feature List", "Capability items", {
        fieldKeys: ["items"],
      });
      break;
    }

    case "imageBlock": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("image", "IMG", "Image", fileLabel(section.image), { fieldKeys: ["image"] });
      break;
    }

    case "ocrFeatures": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("image", "IMG", "Feature Image", fileLabel(section.image), { fieldKeys: ["image"] });
      const featGrp = section.features as { title?: unknown } | undefined;
      if (cleanText(featGrp?.title)) {
        push("features-title", "H2", "Features Title", cleanText(featGrp?.title), {
          fieldKeys: ["features"],
        });
      }
      push("features-items", "CARD", "Features List", "OCR feature items", {
        fieldKeys: ["features"],
      });
      const techGrp = section.technical as { title?: unknown } | undefined;
      if (cleanText(techGrp?.title)) {
        push("technical-title", "H2", "Technical Title", cleanText(techGrp?.title), {
          fieldKeys: ["technical"],
        });
      }
      push("technical-items", "CARD", "Technical List", "Technical capability items", {
        fieldKeys: ["technical"],
      });
      push("flowTitle", "H2", "Flow Title", cleanText(section.flowTitle), {
        fieldKeys: ["flowTitle"],
      });
      push("flowImage", "IMG", "Flow Diagram", fileLabel(section.flowImage), {
        fieldKeys: ["flowImage"],
      });
      break;
    }

    case "productStats": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("image", "IMG", "Showcase Image", fileLabel(section.image), { fieldKeys: ["image"] });
      asArray(section.stats).forEach((stat, i) => {
        const n = i + 1;
        const val = cleanText(stat.value);
        const lbl = cleanText(stat.label);
        push(`stat-${i}`, "CARD", `Stat ${n}`, [val, lbl].filter(Boolean).join(" · "), {
          arrayItem: { prop: "stats", index: i, subKeys: ["value", "label"] },
        });
        push(`stat-${i}-value`, "H2", `Stat ${n} Value`, val, {
          arrayItem: { prop: "stats", index: i, subKeys: ["value"] },
        });
        push(`stat-${i}-label`, "B1", `Stat ${n} Label`, lbl, {
          arrayItem: { prop: "stats", index: i, subKeys: ["label"] },
        });
      });
      break;
    }

    case "marketGap": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("points", "CARD", "Gap Points", "Bullet points", { fieldKeys: ["points"] });
      push("quoteCard", "CARD", "Quote Card", cleanText(section.quoteTitle, "Callout"), {
        fieldKeys: ["quoteImage", "quoteTitle", "quoteText"],
      });
      push("quoteImage", "IMG", "Quote Image", fileLabel(section.quoteImage), {
        fieldKeys: ["quoteImage"],
      });
      push("quoteTitle", "H2", "Quote Title", cleanText(section.quoteTitle), {
        fieldKeys: ["quoteTitle"],
      });
      push("quoteText", "B1", "Quote Text", cleanText(section.quoteText), {
        fieldKeys: ["quoteText"],
      });
      break;
    }

    case "purpose": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("image", "IMG", "Overview Image", fileLabel(section.image), { fieldKeys: ["image"] });
      asArray(section.items).forEach((item, i) => {
        push(`item-${i}`, "CARD", `Highlight ${i + 1}`, cleanText(item.label), {
          arrayItem: { prop: "items", index: i, subKeys: ["icon", "label"] },
        });
      });
      break;
    }

    case "coreBenefits": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      asArray(section.boxes).forEach((box, i) => {
        const n = i + 1;
        const bodyPreview = Array.isArray(box.paragraphs)
          ? cleanText((box.paragraphs as string[]).join(" "), "Card body")
          : "Card body";
        push(`box-${i}`, "CARD", `Benefit Box ${n}`, cleanText(box.title, "Visual tile"), {
          arrayItem: { prop: "boxes", index: i, subKeys: ["image", "title", "paragraphs"] },
        });
        push(`box-${i}-image`, "IMG", `Benefit ${n} Image`, fileLabel(box.image), {
          arrayItem: { prop: "boxes", index: i, subKeys: ["image"] },
        });
        if (cleanText(box.title) || (Array.isArray(box.paragraphs) && box.paragraphs.length > 0)) {
          push(`box-${i}-title`, "H2", `Benefit ${n} Heading`, cleanText(box.title, "Heading"), {
            arrayItem: { prop: "boxes", index: i, subKeys: ["title"] },
          });
          push(`box-${i}-text`, "B1", `Benefit ${n} Body`, bodyPreview, {
            arrayItem: { prop: "boxes", index: i, subKeys: ["paragraphs"] },
          });
        }
      });
      asArray(section.halfBoxes).forEach((box, i) => {
        const n = i + 1;
        const bodyPreview = Array.isArray(box.paragraphs)
          ? cleanText((box.paragraphs as string[]).join(" "), "Card body")
          : "Card body";
        push(`halfBox-${i}`, "CARD", `Half Box ${n}`, cleanText(box.title, "Feature tile"), {
          arrayItem: { prop: "halfBoxes", index: i, subKeys: ["image", "title", "paragraphs"] },
        });
        push(`halfBox-${i}-image`, "IMG", `Half Box ${n} Image`, fileLabel(box.image), {
          arrayItem: { prop: "halfBoxes", index: i, subKeys: ["image"] },
        });
        if (cleanText(box.title) || (Array.isArray(box.paragraphs) && box.paragraphs.length > 0)) {
          push(
            `halfBox-${i}-title`,
            "H2",
            `Half Box ${n} Heading`,
            cleanText(box.title, "Heading"),
            {
              arrayItem: { prop: "halfBoxes", index: i, subKeys: ["title"] },
            },
          );
          push(`halfBox-${i}-text`, "B1", `Half Box ${n} Body`, bodyPreview, {
            arrayItem: { prop: "halfBoxes", index: i, subKeys: ["paragraphs"] },
          });
        }
      });
      break;
    }

    case "idcServices": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      asArray(section.items).forEach((item, i) => {
        push(`item-${i}`, "CARD", `Service ${i + 1}`, cleanText(item.label), {
          arrayItem: { prop: "items", index: i, subKeys: ["icon", "label"] },
        });
      });
      push("image", "IMG", "Services Graphic", fileLabel(section.image), { fieldKeys: ["image"] });
      break;
    }

    case "customBlock": {
      const items = Array.isArray(section.items) ? (section.items as CustomBlockItem[]) : [];
      items.forEach((item, i) => {
        push(item.id, customItemTag(item), customItemLabel(item), customItemPreview(item), {
          arrayItem: { prop: "items", index: i },
        });
      });
      break;
    }

    case "serviceHero": {
      push("breadcrumb", "NOTE", "Breadcrumb", "Breadcrumb trail", { fieldKeys: ["crumbs"] });
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H1", "Heading", cleanText(section.title), { fieldKeys: ["title"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("image", "IMG", "Hero Image", fileLabel(section.image), { fieldKeys: ["image"] });
      break;
    }

    case "serviceWhyPillars": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      asArray(section.pillars).forEach((p, i) => {
        const n = i + 1;
        push(`pillar-${i}`, "CARD", `Pillar ${n}`, cleanText(p.title, `Pillar ${n}`), {
          arrayItem: { prop: "pillars", index: i, subKeys: ["icon", "title", "text"] },
        });
        push(`pillar-${i}-icon`, "IMG", `Pillar ${n} Icon`, fileLabel(p.icon, "Icon"), {
          arrayItem: { prop: "pillars", index: i, subKeys: ["icon"] },
        });
        push(`pillar-${i}-title`, "H2", `Pillar ${n} Title`, cleanText(p.title), {
          arrayItem: { prop: "pillars", index: i, subKeys: ["title"] },
        });
        push(`pillar-${i}-text`, "B1", `Pillar ${n} Text`, cleanText(p.text), {
          arrayItem: { prop: "pillars", index: i, subKeys: ["text"] },
        });
      });
      break;
    }

    case "serviceCtaBanner": {
      push("image", "IMG", "Banner Image", fileLabel(section.image), { fieldKeys: ["image"] });
      push("heading", "H2", "CTA Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("button", "BTN", "CTA Button", cleanText(section.buttonLabel), {
        fieldKeys: ["buttonLabel"],
      });
      break;
    }

    case "serviceChallenges": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("challengesTitle", "H2", "Challenges Heading", cleanText(section.challengesTitle), {
        fieldKeys: ["challengesTitle"],
      });
      push("solutionsTitle", "H2", "Solutions Heading", cleanText(section.solutionsTitle), {
        fieldKeys: ["solutionsTitle"],
      });
      push("benefitIcon", "IMG", "Benefit Icon", fileLabel(section.benefitIcon, "Benefit Icon"), {
        fieldKeys: ["benefitIcon"],
      });
      asArray(section.challenges).forEach((c, i) => {
        const n = i + 1;
        push(`challenge-${i}`, "CARD", `Challenge ${n}`, cleanText(c.title), {
          arrayItem: { prop: "challenges", index: i, subKeys: ["icon", "title", "text"] },
        });
        push(
          `challenge-${i}-icon`,
          "IMG",
          `Challenge ${n} Bullet Icon`,
          fileLabel(c.icon, "Bullet Dot"),
          {
            arrayItem: { prop: "challenges", index: i, subKeys: ["icon"] },
          },
        );
        push(`challenge-${i}-title`, "H2", `Challenge ${n} Title`, cleanText(c.title), {
          arrayItem: { prop: "challenges", index: i, subKeys: ["title"] },
        });
        push(`challenge-${i}-text`, "B1", `Challenge ${n} Description`, cleanText(c.text), {
          arrayItem: { prop: "challenges", index: i, subKeys: ["text"] },
        });
      });
      asArray(section.solutions).forEach((s, i) => {
        const n = i + 1;
        push(`solution-${i}`, "CARD", `Solution ${n}`, cleanText(s.title), {
          arrayItem: { prop: "solutions", index: i, subKeys: ["icon", "title", "text"] },
        });
        push(
          `solution-${i}-icon`,
          "IMG",
          `Solution ${n} Bullet Icon`,
          fileLabel(s.icon, "Bullet Dot"),
          {
            arrayItem: { prop: "solutions", index: i, subKeys: ["icon"] },
          },
        );
        push(`solution-${i}-title`, "H2", `Solution ${n} Title`, cleanText(s.title), {
          arrayItem: { prop: "solutions", index: i, subKeys: ["title"] },
        });
        push(`solution-${i}-text`, "B1", `Solution ${n} Description`, cleanText(s.text), {
          arrayItem: { prop: "solutions", index: i, subKeys: ["text"] },
        });
      });
      asArray(section.benefits).forEach((b, i) => {
        push(`benefit-${i}`, "CARD", `Benefit ${i + 1}`, cleanText(b.title), {
          arrayItem: { prop: "benefits", index: i, subKeys: ["title", "text"] },
        });
      });
      break;
    }

    case "serviceCapabilities": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("tagline", "H2", "Right Tagline", cleanText(section.tagline), {
        fieldKeys: ["tagline"],
      });
      push("caption", "B1", "Right Caption", cleanText(section.caption), {
        fieldKeys: ["caption"],
      });
      asArray(section.items).forEach((item, i) => {
        const n = i + 1;
        push(`capability-${i}`, "CARD", `Capability ${n}`, cleanText(item.title), {
          arrayItem: { prop: "items", index: i, subKeys: ["title", "text"] },
        });
        push(`capability-${i}-title`, "H2", `Capability ${n} Title`, cleanText(item.title), {
          arrayItem: { prop: "items", index: i, subKeys: ["title"] },
        });
        push(`capability-${i}-text`, "B1", `Capability ${n} Text`, cleanText(item.text), {
          arrayItem: { prop: "items", index: i, subKeys: ["text"] },
        });
      });
      break;
    }

    case "serviceBestPractices": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("image", "IMG", "Best Practices Image", fileLabel(section.image), {
        fieldKeys: ["image"],
      });
      push("itemIcon", "IMG", "Practice Icon", fileLabel(section.itemIcon, "Check Icon"), {
        fieldKeys: ["itemIcon"],
      });
      asArray(section.items).forEach((item, i) => {
        push(`practice-${i}`, "CARD", `Practice ${i + 1}`, cleanText(item.title), {
          arrayItem: { prop: "items", index: i, subKeys: ["title", "text"] },
        });
      });
      break;
    }

    case "serviceProcess": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("button", "BTN", "CTA Button", cleanText(section.buttonLabel), {
        fieldKeys: ["buttonLabel"],
      });
      push("image", "IMG", "Process Image", fileLabel(section.image), { fieldKeys: ["image"] });
      asArray(section.steps).forEach((step, i) => {
        const n = i + 1;
        push(`step-${i}`, "CARD", `Step ${n}`, cleanText(step.title), {
          arrayItem: { prop: "steps", index: i, subKeys: ["icon", "title", "text"] },
        });
        push(`step-${i}-icon`, "IMG", `Step ${n} Icon`, fileLabel(step.icon, "Icon"), {
          arrayItem: { prop: "steps", index: i, subKeys: ["icon"] },
        });
      });
      break;
    }

    case "serviceFaqs": {
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      asArray(section.items).forEach((item, i) => {
        const n = i + 1;
        push(`faq-${i}`, "CARD", `FAQ ${n}`, cleanText(item.question, `FAQ ${n}`), {
          arrayItem: { prop: "items", index: i, subKeys: ["question", "answer"] },
        });
        push(`faq-${i}-question`, "H2", `FAQ ${n} Question`, cleanText(item.question), {
          arrayItem: { prop: "items", index: i, subKeys: ["question"] },
        });
        push(`faq-${i}-answer`, "B1", `FAQ ${n} Answer`, cleanText(item.answer), {
          arrayItem: { prop: "items", index: i, subKeys: ["answer"] },
        });
      });
      break;
    }

    case "serviceCategoryHero": {
      push("breadcrumb", "NOTE", "Breadcrumb", "Breadcrumb trail", { fieldKeys: ["crumbs"] });
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H1", "Heading", cleanText(section.title), { fieldKeys: ["title"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("image", "IMG", "Hero Image", fileLabel(section.image), { fieldKeys: ["image"] });
      break;
    }

    case "serviceSubServices": {
      push("categoryIcon", "IMG", "Category Icon", fileLabel(section.categoryIcon, "Icon"), {
        fieldKeys: ["categoryIcon"],
      });
      push("categoryName", "H2", "Category Name", cleanText(section.categoryName), {
        fieldKeys: ["categoryName"],
      });
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Intro Copy", cleanText(section.text), { fieldKeys: ["text"] });
      asArray(section.items).forEach((item, i) => {
        const n = i + 1;
        push(`subservice-${i}`, "CARD", `Sub-Service ${n}`, cleanText(item.title), {
          arrayItem: { prop: "items", index: i, subKeys: ["title", "text", "linkLabel", "href"] },
        });
        push(`subservice-${i}-title`, "H2", `Sub-Service ${n} Title`, cleanText(item.title), {
          arrayItem: { prop: "items", index: i, subKeys: ["title"] },
        });
        push(`subservice-${i}-text`, "B1", `Sub-Service ${n} Description`, cleanText(item.text), {
          arrayItem: { prop: "items", index: i, subKeys: ["text"] },
        });
      });
      break;
    }

    case "serviceCategoryGradient": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push(
        "highlightIcon",
        "IMG",
        "Highlight Icon",
        fileLabel(section.highlightIcon, "Check Icon"),
        {
          fieldKeys: ["highlightIcon"],
        },
      );
      push("challengesTitle", "H2", "Challenges Heading", cleanText(section.challengesTitle), {
        fieldKeys: ["challengesTitle"],
      });
      push("solutionsTitle", "H2", "Solutions Heading", cleanText(section.solutionsTitle), {
        fieldKeys: ["solutionsTitle"],
      });
      asArray(section.challenges).forEach((c, i) => {
        const n = i + 1;
        push(`challenge-${i}`, "CARD", `Challenge ${n}`, cleanText(c.title), {
          arrayItem: { prop: "challenges", index: i, subKeys: ["icon", "title", "text"] },
        });
        push(
          `challenge-${i}-icon`,
          "IMG",
          `Challenge ${n} Bullet Icon`,
          fileLabel(c.icon, "Bullet Dot"),
          {
            arrayItem: { prop: "challenges", index: i, subKeys: ["icon"] },
          },
        );
        push(`challenge-${i}-title`, "H2", `Challenge ${n} Title`, cleanText(c.title), {
          arrayItem: { prop: "challenges", index: i, subKeys: ["title"] },
        });
        push(`challenge-${i}-text`, "B1", `Challenge ${n} Description`, cleanText(c.text), {
          arrayItem: { prop: "challenges", index: i, subKeys: ["text"] },
        });
      });
      asArray(section.solutions).forEach((s, i) => {
        const n = i + 1;
        push(`solution-${i}`, "CARD", `Solution ${n}`, cleanText(s.title), {
          arrayItem: { prop: "solutions", index: i, subKeys: ["icon", "title", "text"] },
        });
        push(
          `solution-${i}-icon`,
          "IMG",
          `Solution ${n} Bullet Icon`,
          fileLabel(s.icon, "Bullet Dot"),
          {
            arrayItem: { prop: "solutions", index: i, subKeys: ["icon"] },
          },
        );
        push(`solution-${i}-title`, "H2", `Solution ${n} Title`, cleanText(s.title), {
          arrayItem: { prop: "solutions", index: i, subKeys: ["title"] },
        });
        push(`solution-${i}-text`, "B1", `Solution ${n} Description`, cleanText(s.text), {
          arrayItem: { prop: "solutions", index: i, subKeys: ["text"] },
        });
      });
      break;
    }

    case "serviceSplitCta": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("button", "BTN", "CTA Button", cleanText(section.buttonLabel), {
        fieldKeys: ["buttonLabel"],
      });
      push("image", "IMG", "Feature Photo", fileLabel(section.image), { fieldKeys: ["image"] });
      break;
    }

    case "serviceExecutionModels": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      asArray(section.models).forEach((m, i) => {
        const n = i + 1;
        push(`model-${i}`, "CARD", `Model ${n}`, cleanText(m.title, `Model ${n}`), {
          arrayItem: {
            prop: "models",
            index: i,
            subKeys: [
              "image",
              "title",
              "subtitle",
              "intro",
              "benefitsTitle",
              "benefits",
              "bestForTitle",
              "bestFor",
              "footerPrompt",
              "buttonLabel",
            ],
          },
        });
        push(`model-${i}-image`, "IMG", `Model ${n} Header Image`, fileLabel(m.image), {
          arrayItem: { prop: "models", index: i, subKeys: ["image"] },
        });
        push(`model-${i}-title`, "H2", `Model ${n} Title`, cleanText(m.title), {
          arrayItem: { prop: "models", index: i, subKeys: ["title"] },
        });
        push(`model-${i}-subtitle`, "B1", `Model ${n} Subtitle`, cleanText(m.subtitle), {
          arrayItem: { prop: "models", index: i, subKeys: ["subtitle"] },
        });
        push(`model-${i}-intro`, "B1", `Model ${n} Intro`, cleanText(m.intro), {
          arrayItem: { prop: "models", index: i, subKeys: ["intro"] },
        });
        push(`model-${i}-button`, "BTN", `Model ${n} Button`, cleanText(m.buttonLabel), {
          arrayItem: { prop: "models", index: i, subKeys: ["buttonLabel"] },
        });
      });
      break;
    }

    case "serviceStrategyBanner": {
      push("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), { fieldKeys: ["eyebrow"] });
      push("heading", "H2", "Heading", cleanText(section.heading), { fieldKeys: ["heading"] });
      push("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      push("button", "BTN", "CTA Button", cleanText(section.buttonLabel), {
        fieldKeys: ["emailPlaceholder", "buttonLabel"],
      });
      push("image", "IMG", "Strategy Banner Photo", fileLabel(section.image), {
        fieldKeys: ["image"],
      });
      break;
    }
  }

  return nodes;
}

/**
 * Returns the structured hierarchy of a section for the Left Panel (`Page > Section > Layers > Components`):
 * - `primary`: top-level inspectable components (`PILL`, `H1`, `H2`, `B1`, `BTN`, `IMG`, `FORM`, `NOTE`)
 * - `groups`: nested array groups (`HERO SLIDES (3) + Add`, `PILLAR CARDS (3) + Add`, etc.) where each
 *   item is selectable, reorderable, removable, and optionally expands into its own sub-components.
 * - `allNodes`: flat lookup of every selectable node for `RightInspector`.
 */
export function extractSectionStructure(section: Record<string, unknown>): SectionStructure {
  const primary: LayerNode[] = [];
  const groups: ArrayLayerGroup[] = [];
  const allNodes: LayerNode[] = [];
  const seenIds = new Set<string>();

  const registerNode = (node: LayerNode) => {
    if (!seenIds.has(node.objectId)) {
      seenIds.add(node.objectId);
      allNodes.push(node);
    }
    if (node.children) {
      for (const child of node.children) registerNode(child);
    }
  };

  const pushPrimary = (
    objectId: string,
    tag: LayerTag,
    label: string,
    preview: string,
    binding?: LayerBinding,
  ) => {
    const node: LayerNode = {
      objectId,
      tag,
      label,
      preview: preview || label,
      ...(binding ? { binding } : {}),
    };
    primary.push(node);
    registerNode(node);
  };

  const pushGroup = (group: ArrayLayerGroup) => {
    groups.push(group);
    for (const item of group.items) {
      registerNode({
        objectId: item.objectId,
        tag: "CARD",
        label: item.label,
        preview: item.preview,
        binding: item.binding,
        ...(item.children ? { children: item.children } : {}),
      });
    }
  };

  switch (section.type) {
    case "heroSlider": {
      const slides = asArray(section.slides);
      const first = slides[0];
      if (first) {
        pushPrimary("slide-0-title", "H1", "Heading (H1)", cleanText(first.title, "Slide 1"), {
          arrayItem: { prop: "slides", index: 0, subKeys: ["title"] },
        });
        pushPrimary("slide-0-text", "B1", "Body Copy", cleanText(first.text), {
          arrayItem: { prop: "slides", index: 0, subKeys: ["text"] },
        });
        pushPrimary(
          "slide-0-button",
          "BTN",
          "Primary CTA",
          cleanText(first.buttonLabel, "Button"),
          {
            arrayItem: { prop: "slides", index: 0, subKeys: ["buttonLabel"] },
          },
        );
        pushPrimary("slide-0-overlay", "OVL", "Slide 1 Overlay", "Image scrim / overlay");
      }
      pushGroup({
        prop: "slides",
        label: "Hero Slides",
        items: slides.map((slide, i) => {
          const n = i + 1;
          return {
            objectId: `slide-${i}`,
            index: i,
            label: `Slide ${n}`,
            preview: cleanText(slide.title, `Slide ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: {
                prop: "slides",
                index: i,
                subKeys: ["title", "text", "buttonLabel", "background", "variant"],
              },
            },
            children: [
              {
                objectId: `slide-${i}-overlay`,
                tag: "OVL",
                label: `Slide ${n} Overlay`,
                preview: "Image scrim / overlay",
              },
              {
                objectId: `slide-${i}-title`,
                tag: "H1",
                label: `Slide ${n} Heading`,
                preview: cleanText(slide.title, `Slide ${n}`),
                binding: { arrayItem: { prop: "slides", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `slide-${i}-text`,
                tag: "B1",
                label: `Slide ${n} Copy`,
                preview: cleanText(slide.text, "Slide copy"),
                binding: { arrayItem: { prop: "slides", index: i, subKeys: ["text"] } },
              },
              {
                objectId: `slide-${i}-button`,
                tag: "BTN",
                label: `Slide ${n} CTA`,
                preview: cleanText(slide.buttonLabel, "CTA Button"),
                binding: { arrayItem: { prop: "slides", index: i, subKeys: ["buttonLabel"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          variant: idx % 3 === 1 ? "bannerTwo" : idx % 3 === 2 ? "bannerThree" : "",
          title: `New Hero Slide ${idx + 1}`,
          text: "Describe your value proposition and execution focus.",
          buttonLabel: "Let's Build Together",
        }),
      });
      break;
    }

    case "introPillars": {
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("subheading", "B1", "Body Copy", cleanText(section.subheading), {
        fieldKeys: ["subheading"],
      });
      const pillars = asArray(section.pillars);
      pushGroup({
        prop: "pillars",
        label: "Pillar Cards",
        items: pillars.map((p, i) => {
          const n = i + 1;
          return {
            objectId: `pillar-${i}`,
            index: i,
            label: `Pillar ${n}`,
            preview: cleanText(p.title, `Pillar ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: {
                prop: "pillars",
                index: i,
                subKeys: ["icon", "hoverIcon", "title", "text"],
              },
            },
            children: [
              {
                objectId: `pillar-${i}-title`,
                tag: "H2",
                label: `Pillar ${n} Title`,
                preview: cleanText(p.title, `Pillar ${n}`),
                binding: { arrayItem: { prop: "pillars", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `pillar-${i}-text`,
                tag: "B1",
                label: `Pillar ${n} Copy`,
                preview: cleanText(p.text, "Pillar description"),
                binding: { arrayItem: { prop: "pillars", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          boxClass: idx % 3 === 0 ? "boxOne" : idx % 3 === 1 ? "boxtwo" : "boxThree",
          icon: asset("/assets/images/bor-tab-icon1.svg", 46, 46),
          hoverIcon: asset("/assets/images/bor-tab-icon1-color.svg", 46, 46),
          title: `Service Pillar ${idx + 1}`,
          text: "Tailored engineering execution aligned with your business goals.",
        }),
      });
      break;
    }

    case "practices": {
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      const items = asArray(section.items);
      pushGroup({
        prop: "items",
        label: "Practice Cards",
        items: items.map((item, i) => {
          const n = i + 1;
          return {
            objectId: `item-${i}`,
            index: i,
            label: `Practice ${n}`,
            preview: cleanText(item.title, `Practice ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: {
                prop: "items",
                index: i,
                subKeys: ["image", "title", "href", "linkLabel"],
              },
            },
            children: [
              {
                objectId: `item-${i}-image`,
                tag: "IMG",
                label: `Practice ${n} Image`,
                preview: fileLabel(item.image),
                binding: { arrayItem: { prop: "items", index: i, subKeys: ["image"] } },
              },
              {
                objectId: `item-${i}-overlay`,
                tag: "OVL",
                label: `Practice ${n} Overlay`,
                preview: "Card image overlay",
              },
              {
                objectId: `item-${i}-title`,
                tag: "H2",
                label: `Practice ${n} Title`,
                preview: cleanText(item.title, `Practice ${n}`),
                binding: { arrayItem: { prop: "items", index: i, subKeys: ["title"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          image: asset("/assets/images/featured-services/highlighted-practices-img1.jpg", 596, 330),
          title: `Practice Area ${idx + 1}`,
        }),
      });
      break;
    }

    case "serviceTabs": {
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("tabsNav", "CARD", "Tab List", "Service track tabs", {
        fieldKeys: ["tabs"],
      });
      const tabs = asArray(section.tabs);
      pushGroup({
        prop: "tabs",
        label: "Service Tabs",
        items: tabs.map((tab, i) => {
          const n = i + 1;
          const tabName = cleanText(tab.label, `Tab ${n}`);
          const count = Array.isArray(tab.items) ? tab.items.length : 0;
          return {
            objectId: `tab-${i}-heading`,
            index: i,
            label: tabName,
            preview: tabName,
            hasDomObject: true,
            binding: {
              arrayItem: {
                prop: "tabs",
                index: i,
                subKeys: ["label", "heading", "text", "items"],
              },
            },
            children: [
              {
                objectId: `tab-${i}-nav`,
                tag: "BTN",
                label: `${tabName} Tab`,
                preview: tabName,
                binding: {
                  arrayItem: { prop: "tabs", index: i, subKeys: ["label", "icon", "activeIcon"] },
                },
              },
              {
                objectId: `tab-${i}-heading`,
                tag: "H2",
                label: `${tabName} Heading`,
                preview: cleanText(tab.heading, tabName),
                binding: { arrayItem: { prop: "tabs", index: i, subKeys: ["label", "heading"] } },
              },
              {
                objectId: `tab-${i}-text`,
                tag: "B1",
                label: `${tabName} Copy`,
                preview: cleanText(tab.text),
                binding: { arrayItem: { prop: "tabs", index: i, subKeys: ["text"] } },
              },
              {
                objectId: `tab-${i}-items`,
                tag: "CARD",
                label: `${tabName} Deliverables`,
                preview: `${count} deliverables`,
                binding: { arrayItem: { prop: "tabs", index: i, subKeys: ["items"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          key: `tab${idx + 1}`,
          label: `Service Track ${idx + 1}`,
          icon: asset("/assets/images/bor-tab-icon1.png", 24, 24),
          activeIcon: asset("/assets/images/bor-tab-icon1-color.png", 24, 27),
          heading: `Capability Track ${idx + 1}`,
          text: "End-to-end engineering and consulting services tailored to your roadmap.",
          itemIcon: asset("/uploads/2026/05/tab-icon1.svg", 19, 21),
          itemTag: "a",
          items: ["Discovery & Architecture", "Core Implementation", "Managed Support"],
        }),
      });
      break;
    }

    case "clientGrid": {
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      const clients = asArray(section.clients);
      pushGroup({
        prop: "clients",
        label: "Client Cards",
        items: clients.map((client, i) => {
          const n = i + 1;
          return {
            objectId: `client-${i}`,
            index: i,
            label: `Client ${n}`,
            preview: cleanText(client.name, `Client ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: {
                prop: "clients",
                index: i,
                subKeys: ["logo", "hoverLogo", "name", "text"],
              },
            },
            children: [
              {
                objectId: `client-${i}-name`,
                tag: "H2",
                label: `Client ${n} Name`,
                preview: cleanText(client.name),
                binding: { arrayItem: { prop: "clients", index: i, subKeys: ["name"] } },
              },
              {
                objectId: `client-${i}-text`,
                tag: "B1",
                label: `Client ${n} Bio`,
                preview: cleanText(client.text),
                binding: { arrayItem: { prop: "clients", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          logo: asset("/assets/images/client-and-partners/client-01.png", 193, 38),
          hoverLogo: asset("/assets/images/client-and-partners/client-01-w.png", 193, 38),
          name: `Client ${idx + 1}`,
          text: "Strategic technology partner delivering scalable digital solutions.",
        }),
      });
      break;
    }

    case "moduleCards": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      const cards = asArray(section.cards);
      pushGroup({
        prop: "cards",
        label: "Module Cards",
        items: cards.map((card, i) => {
          const n = i + 1;
          return {
            objectId: `card-${i}`,
            index: i,
            label: `Module ${n}`,
            preview: cleanText(card.title, `Module ${n}`),
            hasDomObject: true,
            binding: { arrayItem: { prop: "cards", index: i, subKeys: ["title", "text"] } },
            children: [
              {
                objectId: `card-${i}-overlay`,
                tag: "OVL",
                label: `Challenge ${n} Overlay`,
                preview: "Card background overlay",
              },
              {
                objectId: `card-${i}-title`,
                tag: "H2",
                label: `Module ${n} Title`,
                preview: cleanText(card.title),
                binding: { arrayItem: { prop: "cards", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `card-${i}-text`,
                tag: "B1",
                label: `Module ${n} Copy`,
                preview: cleanText(card.text),
                binding: { arrayItem: { prop: "cards", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          title: `Capability Module ${idx + 1}`,
          text: "Describe the outcomes and technical deliverables included in this module.",
        }),
      });
      break;
    }

    case "challengeCards": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      const cards = asArray(section.cards);
      pushGroup({
        prop: "cards",
        label: "Challenge Cards",
        items: cards.map((card, i) => {
          const n = i + 1;
          return {
            objectId: `card-${i}`,
            index: i,
            label: `Challenge ${n}`,
            preview: cleanText(card.title, `Challenge ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: {
                prop: "cards",
                index: i,
                subKeys: ["icon", "title", "text", "background"],
              },
            },
            children: [
              {
                objectId: `card-${i}-overlay`,
                tag: "OVL",
                label: `Challenge ${n} Overlay`,
                preview: "Card background overlay",
              },
              {
                objectId: `card-${i}-title`,
                tag: "H2",
                label: `Challenge ${n} Title`,
                preview: cleanText(card.title),
                binding: { arrayItem: { prop: "cards", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `card-${i}-text`,
                tag: "B1",
                label: `Challenge ${n} Copy`,
                preview: cleanText(card.text),
                binding: { arrayItem: { prop: "cards", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          icon: asset("/assets/images/touchless-images/icon-challanges1.png", 64, 64),
          title: `Challenge ${idx + 1}`,
          text: "Explain how your solution addresses this operational bottleneck.",
        }),
      });
      break;
    }

    case "storyValues": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("text", "B1", "Story Copy", cleanText(section.text), { fieldKeys: ["text"] });
      pushPrimary("valuesTitle", "H2", "Values Title", cleanText(section.valuesTitle), {
        fieldKeys: ["valuesTitle"],
      });
      const vals = asArray(section.values);
      pushGroup({
        prop: "values",
        label: "Core Values",
        items: vals.map((val, i) => {
          const n = i + 1;
          return {
            objectId: `value-${i}`,
            index: i,
            label: `Value ${n}`,
            preview: cleanText(val.title, `Value ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: { prop: "values", index: i, subKeys: ["icon", "title", "text"] },
            },
            children: [
              {
                objectId: `value-${i}-title`,
                tag: "H2",
                label: `Value ${n} Title`,
                preview: cleanText(val.title, `Value ${n}`),
                binding: { arrayItem: { prop: "values", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `value-${i}-text`,
                tag: "B1",
                label: `Value ${n} Copy`,
                preview: cleanText(val.text),
                binding: { arrayItem: { prop: "values", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          icon: asset("/assets/images/about-green-icon1-w.png", 28, 28),
          title: `Value ${idx + 1}`,
          text: "Core guiding principle behind our client partnerships.",
        }),
      });
      break;
    }

    case "beliefs": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      const items = asArray(section.items);
      pushGroup({
        prop: "items",
        label: "Belief Cards",
        items: items.map((item, i) => {
          const n = i + 1;
          return {
            objectId: `item-${i}`,
            index: i,
            label: `Belief ${n}`,
            preview: cleanText(item.title, `Belief ${n}`),
            hasDomObject: true,
            binding: { arrayItem: { prop: "items", index: i, subKeys: ["title", "text"] } },
            children: [
              {
                objectId: `item-${i}-title`,
                tag: "H2",
                label: `Belief ${n} Title`,
                preview: cleanText(item.title, `Belief ${n}`),
                binding: { arrayItem: { prop: "items", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `item-${i}-text`,
                tag: "B1",
                label: `Belief ${n} Copy`,
                preview: cleanText(item.text),
                binding: { arrayItem: { prop: "items", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          title: `Belief ${idx + 1}`,
          text: "Concise statement explaining this shared principle.",
        }),
      });
      break;
    }

    case "productNav": {
      const items = asArray(section.items);
      pushPrimary("nav", "NOTE", "Anchor Bar", `${items.length} jump links`, {
        fieldKeys: ["items"],
      });
      pushGroup({
        prop: "items",
        label: "Nav Links",
        items: items.map((item, i) => ({
          objectId: `item-${i}`,
          index: i,
          label: `Link ${i + 1}`,
          preview: cleanText(item.label, `Link ${i + 1}`),
          hasDomObject: true,
          binding: { arrayItem: { prop: "items", index: i, subKeys: ["label", "target"] } },
        })),
        createItem: (idx) => ({
          target: `section-${idx + 1}`,
          label: `Section ${idx + 1}`,
        }),
      });
      break;
    }

    case "productIntro": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      if (section.image) {
        pushPrimary("image", "IMG", "Product Image", fileLabel(section.image), {
          fieldKeys: ["image"],
        });
      }
      if (cleanText(section.note)) {
        pushPrimary("note", "NOTE", "Helper Note", cleanText(section.note), {
          fieldKeys: ["note"],
        });
      }
      const features = asArray(section.features);
      if (features.length > 0 || section.features !== undefined) {
        pushGroup({
          prop: "features",
          label: "Feature Cards",
          items: features.map((feat, i) => {
            const n = i + 1;
            return {
              objectId: `feature-${i}`,
              index: i,
              label: `Feature ${n}`,
              preview: cleanText(feat.title, `Feature ${n}`),
              hasDomObject: true,
              binding: {
                arrayItem: { prop: "features", index: i, subKeys: ["icon", "title", "points"] },
              },
              children: [
                {
                  objectId: `feature-${i}-title`,
                  tag: "H2",
                  label: `Feature ${n} Title`,
                  preview: cleanText(feat.title, `Feature ${n}`),
                  binding: { arrayItem: { prop: "features", index: i, subKeys: ["title"] } },
                },
                {
                  objectId: `feature-${i}-points`,
                  tag: "CARD",
                  label: `Feature ${n} Points`,
                  preview: "Bullet list",
                  binding: { arrayItem: { prop: "features", index: i, subKeys: ["points"] } },
                },
              ],
            };
          }),
          createItem: (idx) => ({
            icon: asset("/assets/images/touchless-images/icon-security01.png", 40, 40),
            title: `Feature ${idx + 1}`,
            points: ["Key capability highlight"],
          }),
        });
      }
      break;
    }

    case "productStats": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      pushPrimary("image", "IMG", "Showcase Image", fileLabel(section.image), {
        fieldKeys: ["image"],
      });
      const stats = asArray(section.stats);
      pushGroup({
        prop: "stats",
        label: "Impact Metrics",
        items: stats.map((stat, i) => {
          const n = i + 1;
          const val = cleanText(stat.value);
          const lbl = cleanText(stat.label);
          return {
            objectId: `stat-${i}`,
            index: i,
            label: `Stat ${n}`,
            preview: [val, lbl].filter(Boolean).join(" — ") || `Stat ${n}`,
            hasDomObject: true,
            binding: { arrayItem: { prop: "stats", index: i, subKeys: ["value", "label"] } },
            children: [
              {
                objectId: `stat-${i}-value`,
                tag: "H2",
                label: `Stat ${n} Value`,
                preview: val,
                binding: { arrayItem: { prop: "stats", index: i, subKeys: ["value"] } },
              },
              {
                objectId: `stat-${i}-label`,
                tag: "B1",
                label: `Stat ${n} Label`,
                preview: lbl,
                binding: { arrayItem: { prop: "stats", index: i, subKeys: ["label"] } },
              },
            ],
          };
        }),
        createItem: () => ({ value: "99%", label: "Reliability\nTarget" }),
      });
      break;
    }

    case "marketGap": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("quoteCard", "CARD", "Quote Card", cleanText(section.quoteTitle, "Callout"), {
        fieldKeys: ["quoteImage", "quoteTitle", "quoteText"],
      });
      pushPrimary("quoteImage", "IMG", "Quote Image", fileLabel(section.quoteImage), {
        fieldKeys: ["quoteImage"],
      });
      pushPrimary("quoteTitle", "H2", "Quote Title", cleanText(section.quoteTitle), {
        fieldKeys: ["quoteTitle"],
      });
      pushPrimary("quoteText", "B1", "Quote Text", cleanText(section.quoteText), {
        fieldKeys: ["quoteText"],
      });
      const rawPoints = Array.isArray(section.points) ? (section.points as unknown[]) : [];
      pushGroup({
        prop: "points",
        label: "Bullet List",
        items: rawPoints.map((pt, i) => ({
          objectId: `point-${i}`,
          index: i,
          label: `Bullet ${i + 1}`,
          preview: cleanText(pt, `Bullet ${i + 1}`),
          hasDomObject: true,
          binding: { arrayItem: { prop: "points", index: i } },
        })),
        createItem: (idx) => `New bullet point ${idx + 1}`,
      });
      break;
    }

    case "coreBenefits": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      const boxes = asArray(section.boxes);
      pushGroup({
        prop: "boxes",
        label: "Benefit Boxes",
        items: boxes.map((box, i) => {
          const n = i + 1;
          return {
            objectId: `box-${i}`,
            index: i,
            label: `Benefit ${n}`,
            preview: cleanText(box.title, `Visual Tile ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: { prop: "boxes", index: i, subKeys: ["image", "title", "paragraphs"] },
            },
            children: [
              {
                objectId: `box-${i}-image`,
                tag: "IMG",
                label: `Benefit ${n} Image`,
                preview: fileLabel(box.image),
                binding: { arrayItem: { prop: "boxes", index: i, subKeys: ["image"] } },
              },
              {
                objectId: `box-${i}-overlay`,
                tag: "OVL",
                label: `Benefit ${n} Overlay`,
                preview: "Image overlay",
              },
              ...(cleanText(box.title) ||
              (Array.isArray(box.paragraphs) && box.paragraphs.length > 0)
                ? [
                    {
                      objectId: `box-${i}-content`,
                      tag: "CARD" as const,
                      label: `Benefit ${n} Text Group`,
                      preview: cleanText(box.title, "Heading & Body"),
                      binding: {
                        arrayItem: { prop: "boxes", index: i, subKeys: ["title", "paragraphs"] },
                      },
                      children: [
                        {
                          objectId: `box-${i}-title`,
                          tag: "H2" as const,
                          label: `Benefit ${n} Heading`,
                          preview: cleanText(box.title, "Heading"),
                          binding: { arrayItem: { prop: "boxes", index: i, subKeys: ["title"] } },
                        },
                        {
                          objectId: `box-${i}-text`,
                          tag: "B1" as const,
                          label: `Benefit ${n} Body`,
                          preview: Array.isArray(box.paragraphs)
                            ? cleanText((box.paragraphs as string[]).join(" "), "Card body")
                            : "Card body",
                          binding: {
                            arrayItem: { prop: "boxes", index: i, subKeys: ["paragraphs"] },
                          },
                        },
                      ],
                    },
                  ]
                : []),
            ],
          };
        }),
        createItem: (idx) => ({
          column: "col-sm-6",
          boxClass: "pmsBox-1",
          image: asset("/assets/images/pms/pms-img1.png", 290, 253),
          title: `Benefit ${idx + 1}`,
          paragraphs: ["Describe the operational advantage delivered by this capability."],
        }),
      });
      const halfBoxes = asArray(section.halfBoxes);
      pushGroup({
        prop: "halfBoxes",
        label: "Half-Width Boxes",
        items: halfBoxes.map((box, i) => {
          const n = i + 1;
          return {
            objectId: `halfBox-${i}`,
            index: i,
            label: `Half Box ${n}`,
            preview: cleanText(box.title, `Feature Tile ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: { prop: "halfBoxes", index: i, subKeys: ["image", "title", "paragraphs"] },
            },
            children: [
              {
                objectId: `halfBox-${i}-image`,
                tag: "IMG",
                label: `Half Box ${n} Image`,
                preview: fileLabel(box.image),
                binding: { arrayItem: { prop: "halfBoxes", index: i, subKeys: ["image"] } },
              },
              {
                objectId: `halfBox-${i}-overlay`,
                tag: "OVL",
                label: `Half Box ${n} Overlay`,
                preview: "Image overlay",
              },
              ...(cleanText(box.title) ||
              (Array.isArray(box.paragraphs) && box.paragraphs.length > 0)
                ? [
                    {
                      objectId: `halfBox-${i}-content`,
                      tag: "CARD" as const,
                      label: `Half Box ${n} Text Group`,
                      preview: cleanText(box.title, "Heading & Body"),
                      binding: {
                        arrayItem: {
                          prop: "halfBoxes",
                          index: i,
                          subKeys: ["title", "paragraphs"],
                        },
                      },
                      children: [
                        {
                          objectId: `halfBox-${i}-title`,
                          tag: "H2" as const,
                          label: `Half Box ${n} Heading`,
                          preview: cleanText(box.title, "Heading"),
                          binding: {
                            arrayItem: { prop: "halfBoxes", index: i, subKeys: ["title"] },
                          },
                        },
                        {
                          objectId: `halfBox-${i}-text`,
                          tag: "B1" as const,
                          label: `Half Box ${n} Body`,
                          preview: Array.isArray(box.paragraphs)
                            ? cleanText((box.paragraphs as string[]).join(" "), "Card body")
                            : "Card body",
                          binding: {
                            arrayItem: { prop: "halfBoxes", index: i, subKeys: ["paragraphs"] },
                          },
                        },
                      ],
                    },
                  ]
                : []),
            ],
          };
        }),
        createItem: (idx) => ({
          column: "col-sm-6",
          boxClass: "pmsHalfBoxArea",
          image: asset("/assets/images/pms/pms-img15.png", 720, 238),
          title: `Feature Tile ${idx + 1}`,
          paragraphs: ["Concise overview of this enterprise feature."],
        }),
      });
      break;
    }

    case "idcServices": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("image", "IMG", "Services Graphic", fileLabel(section.image), {
        fieldKeys: ["image"],
      });
      const items = asArray(section.items);
      pushGroup({
        prop: "items",
        label: "Service Deliverables",
        items: items.map((item, i) => ({
          objectId: `item-${i}`,
          index: i,
          label: `Service ${i + 1}`,
          preview: cleanText(item.label, `Service ${i + 1}`),
          hasDomObject: true,
          binding: { arrayItem: { prop: "items", index: i, subKeys: ["icon", "label"] } },
        })),
        createItem: (idx) => ({
          icon: asset("/assets/images/idc-service-icon1.png", 512, 512),
          label: `Deliverable ${idx + 1}`,
        }),
      });
      break;
    }

    case "whyWork": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      pushPrimary("accordion", "CARD", "Accordion", cleanText(section.accordionTitle, "Items"), {
        fieldKeys: ["accordionTitle", "items"],
      });
      pushPrimary("accordionTitle", "H2", "Accordion Title", cleanText(section.accordionTitle), {
        fieldKeys: ["accordionTitle"],
      });
      const items = asArray(section.items);
      pushGroup({
        prop: "items",
        label: "Accordion Items",
        items: items.map((item, i) => ({
          objectId: `whyWork-item-${i}`,
          index: i,
          label: `Item ${i + 1}`,
          preview: cleanText(item.title, `Item ${i + 1}`),
          hasDomObject: true,
          binding: { arrayItem: { prop: "items", index: i, subKeys: ["title", "points"] } },
        })),
        createItem: (idx) => ({
          title: `Audience Segment ${idx + 1}`,
          points: ["Key delivery advantage for this client group"],
        }),
      });
      break;
    }

    case "serviceAccordion": {
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      pushPrimary("accordion", "CARD", "Accordion", "Service tracks", {
        fieldKeys: ["items"],
      });
      const items = asArray(section.items);
      pushGroup({
        prop: "items",
        label: "Service Tracks",
        items: items.map((item, i) => ({
          objectId: `serviceAccordion-item-${i}`,
          index: i,
          label: `Track ${i + 1}`,
          preview: cleanText(item.title, `Track ${i + 1}`),
          hasDomObject: true,
          binding: {
            arrayItem: { prop: "items", index: i, subKeys: ["icon", "title", "summary", "points"] },
          },
        })),
        createItem: (idx) => ({
          icon: asset("/assets/images/bor-tab-icon1.png", 24, 24),
          title: `Execution Track ${idx + 1}`,
          summary: "Summary of this service track.",
          points: ["Deliverable 1", "Deliverable 2"],
        }),
      });
      break;
    }

    case "customBlock": {
      const items = Array.isArray(section.items) ? (section.items as CustomBlockItem[]) : [];
      pushGroup({
        prop: "items",
        label: "Components",
        items: items.map((item, i) => ({
          objectId: item.id,
          index: i,
          label: customItemLabel(item),
          preview: customItemPreview(item),
          hasDomObject: true,
          binding: { arrayItem: { prop: "items", index: i } },
          children:
            item.kind === "image" || (item.kind === "card" && Boolean(item.image))
              ? [
                  {
                    objectId: `${item.id}-overlay`,
                    tag: "OVL",
                    label: `${customItemLabel(item)} Overlay`,
                    preview: "Image overlay",
                  },
                ]
              : undefined,
        })),
        createItem: () => ({
          id: makeComponentId("b2"),
          kind: "text",
          level: "body2",
          text: "New text block — click to edit content and style.",
        }),
      });
      break;
    }

    case "serviceHero": {
      pushPrimary("breadcrumb", "NOTE", "Breadcrumb", "Breadcrumb trail", {
        fieldKeys: ["crumbs"],
      });
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H1", "Heading", cleanText(section.title), { fieldKeys: ["title"] });
      pushPrimary("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      pushPrimary("image", "IMG", "Hero Image", fileLabel(section.image), {
        fieldKeys: ["image"],
      });
      break;
    }

    case "serviceWhyPillars": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      const pillars = asArray(section.pillars);
      pushGroup({
        prop: "pillars",
        label: "Why Jami Pillars",
        items: pillars.map((p, i) => {
          const n = i + 1;
          return {
            objectId: `pillar-${i}`,
            index: i,
            label: `Pillar ${n}`,
            preview: cleanText(p.title, `Pillar ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: { prop: "pillars", index: i, subKeys: ["icon", "title", "text"] },
            },
            children: [
              {
                objectId: `pillar-${i}-icon`,
                tag: "IMG",
                label: `Pillar ${n} Icon`,
                preview: fileLabel(p.icon, "Icon"),
                binding: { arrayItem: { prop: "pillars", index: i, subKeys: ["icon"] } },
              },
              {
                objectId: `pillar-${i}-title`,
                tag: "H2",
                label: `Pillar ${n} Title`,
                preview: cleanText(p.title),
                binding: { arrayItem: { prop: "pillars", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `pillar-${i}-text`,
                tag: "B1",
                label: `Pillar ${n} Text`,
                preview: cleanText(p.text),
                binding: { arrayItem: { prop: "pillars", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          icon: asset("/images/services/product-platform/why-1-architecture.svg", 40, 40),
          title: `Value Pillar ${idx + 1}`,
          text: "Describe how Jami Partners delivers measurable value in this area.",
        }),
      });
      break;
    }

    case "serviceCtaBanner": {
      pushPrimary("heading", "H2", "CTA Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("button", "BTN", "CTA Button", cleanText(section.buttonLabel), {
        fieldKeys: ["buttonLabel"],
      });
      pushPrimary("image", "IMG", "Banner Image", fileLabel(section.image), {
        fieldKeys: ["image"],
      });
      break;
    }

    case "serviceChallenges": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("challengesTitle", "H2", "Challenges Title", cleanText(section.challengesTitle), {
        fieldKeys: ["challengesTitle"],
      });
      pushPrimary("solutionsTitle", "H2", "Solutions Title", cleanText(section.solutionsTitle), {
        fieldKeys: ["solutionsTitle"],
      });
      pushPrimary(
        "benefitIcon",
        "IMG",
        "Benefit Icon",
        fileLabel(section.benefitIcon, "Benefit Icon"),
        { fieldKeys: ["benefitIcon"] },
      );
      const challenges = asArray(section.challenges);
      pushGroup({
        prop: "challenges",
        label: "Challenges",
        items: challenges.map((item, i) => {
          const n = i + 1;
          return {
            objectId: `challenge-${i}`,
            index: i,
            label: `Challenge ${n}`,
            preview: cleanText(item.title, `Challenge ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: { prop: "challenges", index: i, subKeys: ["icon", "title", "text"] },
            },
            children: [
              {
                objectId: `challenge-${i}-icon`,
                tag: "IMG",
                label: `Challenge ${n} Bullet Icon`,
                preview: fileLabel(item.icon, "Bullet Dot"),
                binding: { arrayItem: { prop: "challenges", index: i, subKeys: ["icon"] } },
              },
              {
                objectId: `challenge-${i}-title`,
                tag: "H2",
                label: `Challenge ${n} Title`,
                preview: cleanText(item.title),
                binding: { arrayItem: { prop: "challenges", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `challenge-${i}-text`,
                tag: "B1",
                label: `Challenge ${n} Description`,
                preview: cleanText(item.text),
                binding: { arrayItem: { prop: "challenges", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          title: `Challenge ${idx + 1}`,
          text: "Describe the key business or technical bottleneck.",
        }),
      });
      const solutions = asArray(section.solutions);
      pushGroup({
        prop: "solutions",
        label: "Solutions",
        items: solutions.map((item, i) => {
          const n = i + 1;
          return {
            objectId: `solution-${i}`,
            index: i,
            label: `Solution ${n}`,
            preview: cleanText(item.title, `Solution ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: { prop: "solutions", index: i, subKeys: ["icon", "title", "text"] },
            },
            children: [
              {
                objectId: `solution-${i}-icon`,
                tag: "IMG",
                label: `Solution ${n} Bullet Icon`,
                preview: fileLabel(item.icon, "Bullet Dot"),
                binding: { arrayItem: { prop: "solutions", index: i, subKeys: ["icon"] } },
              },
              {
                objectId: `solution-${i}-title`,
                tag: "H2",
                label: `Solution ${n} Title`,
                preview: cleanText(item.title),
                binding: { arrayItem: { prop: "solutions", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `solution-${i}-text`,
                tag: "B1",
                label: `Solution ${n} Description`,
                preview: cleanText(item.text),
                binding: { arrayItem: { prop: "solutions", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          title: `Solution ${idx + 1}`,
          text: "Describe how Jami Partners solves this challenge.",
        }),
      });
      const benefits = asArray(section.benefits);
      pushGroup({
        prop: "benefits",
        label: "Benefits",
        items: benefits.map((item, i) => ({
          objectId: `benefit-${i}`,
          index: i,
          label: `Benefit ${i + 1}`,
          preview: cleanText(item.title, `Benefit ${i + 1}`),
          hasDomObject: true,
          binding: { arrayItem: { prop: "benefits", index: i, subKeys: ["title", "text"] } },
        })),
        createItem: (idx) => ({
          title: `Benefit ${idx + 1}`,
          text: "Describe the measurable outcome delivered to clients.",
        }),
      });
      break;
    }

    case "serviceCapabilities": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("tagline", "H2", "Right Tagline", cleanText(section.tagline), {
        fieldKeys: ["tagline"],
      });
      pushPrimary("caption", "B1", "Right Caption", cleanText(section.caption), {
        fieldKeys: ["caption"],
      });
      const items = asArray(section.items);
      pushGroup({
        prop: "items",
        label: "Core Capabilities",
        items: items.map((item, i) => {
          const n = i + 1;
          return {
            objectId: `capability-${i}`,
            index: i,
            label: `Capability ${n}`,
            preview: cleanText(item.title, `Capability ${n}`),
            hasDomObject: true,
            binding: { arrayItem: { prop: "items", index: i, subKeys: ["title", "text"] } },
            children: [
              {
                objectId: `capability-${i}-title`,
                tag: "H2",
                label: `Capability ${n} Title`,
                preview: cleanText(item.title),
                binding: { arrayItem: { prop: "items", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `capability-${i}-text`,
                tag: "B1",
                label: `Capability ${n} Text`,
                preview: cleanText(item.text),
                binding: { arrayItem: { prop: "items", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          title: `Capability ${idx + 1}`,
          text: "Describe this core service capability and the business value it delivers.",
        }),
      });
      break;
    }

    case "serviceBestPractices": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("image", "IMG", "Best Practices Image", fileLabel(section.image), {
        fieldKeys: ["image"],
      });
      pushPrimary("itemIcon", "IMG", "Practice Icon", fileLabel(section.itemIcon, "Check Icon"), {
        fieldKeys: ["itemIcon"],
      });
      const items = asArray(section.items);
      pushGroup({
        prop: "items",
        label: "Best Practices",
        items: items.map((item, i) => ({
          objectId: `practice-${i}`,
          index: i,
          label: `Practice ${i + 1}`,
          preview: cleanText(item.title, `Practice ${i + 1}`),
          hasDomObject: true,
          binding: { arrayItem: { prop: "items", index: i, subKeys: ["title", "text"] } },
        })),
        createItem: (idx) => ({
          title: `Best Practice ${idx + 1}`,
          text: "Describe the engineering standard and operational impact.",
        }),
      });
      break;
    }

    case "serviceProcess": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("button", "BTN", "CTA Button", cleanText(section.buttonLabel), {
        fieldKeys: ["buttonLabel"],
      });
      pushPrimary("image", "IMG", "Process Image", fileLabel(section.image), {
        fieldKeys: ["image"],
      });
      const steps = asArray(section.steps);
      pushGroup({
        prop: "steps",
        label: "Process Steps",
        items: steps.map((step, i) => {
          const n = i + 1;
          return {
            objectId: `step-${i}`,
            index: i,
            label: `Step ${n}`,
            preview: cleanText(step.title, `Step ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: { prop: "steps", index: i, subKeys: ["icon", "title", "text"] },
            },
            children: [
              {
                objectId: `step-${i}-icon`,
                tag: "IMG",
                label: `Step ${n} Icon`,
                preview: fileLabel(step.icon, "Icon"),
                binding: { arrayItem: { prop: "steps", index: i, subKeys: ["icon"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          icon: asset("/images/services/product-platform/step-1-discover.svg", 28, 28),
          title: `${idx + 1}. New Step`,
          text: "Describe what happens during this phase of delivery.",
        }),
      });
      break;
    }

    case "serviceFaqs": {
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      const items = asArray(section.items);
      pushGroup({
        prop: "items",
        label: "FAQs",
        items: items.map((item, i) => {
          const n = i + 1;
          return {
            objectId: `faq-${i}`,
            index: i,
            label: `FAQ ${n}`,
            preview: cleanText(item.question, `FAQ ${n}`),
            hasDomObject: true,
            binding: { arrayItem: { prop: "items", index: i, subKeys: ["question", "answer"] } },
            children: [
              {
                objectId: `faq-${i}-question`,
                tag: "H2",
                label: `FAQ ${n} Question`,
                preview: cleanText(item.question),
                binding: { arrayItem: { prop: "items", index: i, subKeys: ["question"] } },
              },
              {
                objectId: `faq-${i}-answer`,
                tag: "B1",
                label: `FAQ ${n} Answer`,
                preview: cleanText(item.answer),
                binding: { arrayItem: { prop: "items", index: i, subKeys: ["answer"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          question: `New Frequently Asked Question ${idx + 1}?`,
          answer: "Provide a clear, concise answer for prospective clients.",
        }),
      });
      break;
    }

    case "serviceCategoryHero": {
      pushPrimary("breadcrumb", "NOTE", "Breadcrumb", "Breadcrumb trail", {
        fieldKeys: ["crumbs"],
      });
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H1", "Heading", cleanText(section.title), { fieldKeys: ["title"] });
      pushPrimary("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      pushPrimary("image", "IMG", "Hero Image", fileLabel(section.image), {
        fieldKeys: ["image"],
      });
      break;
    }

    case "serviceSubServices": {
      pushPrimary("categoryIcon", "IMG", "Category Icon", fileLabel(section.categoryIcon, "Icon"), {
        fieldKeys: ["categoryIcon"],
      });
      pushPrimary("categoryName", "H2", "Category Name", cleanText(section.categoryName), {
        fieldKeys: ["categoryName"],
      });
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("text", "B1", "Intro Copy", cleanText(section.text), { fieldKeys: ["text"] });
      const items = asArray(section.items);
      pushGroup({
        prop: "items",
        label: "Sub-Services",
        items: items.map((item, i) => {
          const n = i + 1;
          return {
            objectId: `subservice-${i}`,
            index: i,
            label: `Sub-Service ${n}`,
            preview: cleanText(item.title, `Sub-Service ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: {
                prop: "items",
                index: i,
                subKeys: ["title", "text", "linkLabel", "href"],
              },
            },
            children: [
              {
                objectId: `subservice-${i}-title`,
                tag: "H2",
                label: `Sub-Service ${n} Title`,
                preview: cleanText(item.title),
                binding: { arrayItem: { prop: "items", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `subservice-${i}-text`,
                tag: "B1",
                label: `Sub-Service ${n} Description`,
                preview: cleanText(item.text),
                binding: { arrayItem: { prop: "items", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          title: `Sub-Service ${idx + 1}`,
          text: "Short description explaining the value and scope of this sub-service.",
          linkLabel: "Learn More",
          href: "/services",
        }),
      });
      break;
    }

    case "serviceCategoryGradient": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary(
        "highlightIcon",
        "IMG",
        "Highlight Icon",
        fileLabel(section.highlightIcon, "Check Icon"),
        { fieldKeys: ["highlightIcon"] },
      );
      pushPrimary("challengesTitle", "H2", "Challenges Title", cleanText(section.challengesTitle), {
        fieldKeys: ["challengesTitle"],
      });
      pushPrimary("solutionsTitle", "H2", "Solutions Title", cleanText(section.solutionsTitle), {
        fieldKeys: ["solutionsTitle"],
      });
      const challenges = asArray(section.challenges);
      pushGroup({
        prop: "challenges",
        label: "Challenges",
        items: challenges.map((c, i) => {
          const n = i + 1;
          return {
            objectId: `challenge-${i}`,
            index: i,
            label: `Challenge ${n}`,
            preview: cleanText(c.title, `Challenge ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: { prop: "challenges", index: i, subKeys: ["icon", "title", "text"] },
            },
            children: [
              {
                objectId: `challenge-${i}-icon`,
                tag: "IMG",
                label: `Challenge ${n} Bullet Icon`,
                preview: fileLabel(c.icon, "Bullet Dot"),
                binding: { arrayItem: { prop: "challenges", index: i, subKeys: ["icon"] } },
              },
              {
                objectId: `challenge-${i}-title`,
                tag: "H2",
                label: `Challenge ${n} Title`,
                preview: cleanText(c.title),
                binding: { arrayItem: { prop: "challenges", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `challenge-${i}-text`,
                tag: "B1",
                label: `Challenge ${n} Description`,
                preview: cleanText(c.text),
                binding: { arrayItem: { prop: "challenges", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          title: `Challenge ${idx + 1}`,
          text: "Describe the key business or technology bottleneck.",
        }),
      });
      const solutions = asArray(section.solutions);
      pushGroup({
        prop: "solutions",
        label: "Solutions",
        items: solutions.map((s, i) => {
          const n = i + 1;
          return {
            objectId: `solution-${i}`,
            index: i,
            label: `Solution ${n}`,
            preview: cleanText(s.title, `Solution ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: { prop: "solutions", index: i, subKeys: ["icon", "title", "text"] },
            },
            children: [
              {
                objectId: `solution-${i}-icon`,
                tag: "IMG",
                label: `Solution ${n} Bullet Icon`,
                preview: fileLabel(s.icon, "Bullet Dot"),
                binding: { arrayItem: { prop: "solutions", index: i, subKeys: ["icon"] } },
              },
              {
                objectId: `solution-${i}-title`,
                tag: "H2",
                label: `Solution ${n} Title`,
                preview: cleanText(s.title),
                binding: { arrayItem: { prop: "solutions", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `solution-${i}-text`,
                tag: "B1",
                label: `Solution ${n} Description`,
                preview: cleanText(s.text),
                binding: { arrayItem: { prop: "solutions", index: i, subKeys: ["text"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          title: `Solution ${idx + 1}`,
          text: "Describe how Jami Partners solves this challenge.",
        }),
      });
      break;
    }

    case "serviceSplitCta": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      pushPrimary("button", "BTN", "CTA Button", cleanText(section.buttonLabel), {
        fieldKeys: ["buttonLabel"],
      });
      pushPrimary("image", "IMG", "Feature Photo", fileLabel(section.image), {
        fieldKeys: ["image"],
      });
      break;
    }

    case "serviceExecutionModels": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      const models = asArray(section.models);
      pushGroup({
        prop: "models",
        label: "Execution Models",
        items: models.map((m, i) => {
          const n = i + 1;
          return {
            objectId: `model-${i}`,
            index: i,
            label: `Model ${n}`,
            preview: cleanText(m.title, `Model ${n}`),
            hasDomObject: true,
            binding: {
              arrayItem: {
                prop: "models",
                index: i,
                subKeys: [
                  "image",
                  "title",
                  "subtitle",
                  "intro",
                  "benefitsTitle",
                  "benefits",
                  "bestForTitle",
                  "bestFor",
                  "footerPrompt",
                  "buttonLabel",
                ],
              },
            },
            children: [
              {
                objectId: `model-${i}-image`,
                tag: "IMG",
                label: `Model ${n} Header Image`,
                preview: fileLabel(m.image, "Header photo"),
                binding: { arrayItem: { prop: "models", index: i, subKeys: ["image"] } },
              },
              {
                objectId: `model-${i}-overlay`,
                tag: "OVL",
                label: `Model ${n} Overlay`,
                preview: "Header scrim / overlay",
              },
              {
                objectId: `model-${i}-title`,
                tag: "H2",
                label: `Model ${n} Title`,
                preview: cleanText(m.title),
                binding: { arrayItem: { prop: "models", index: i, subKeys: ["title"] } },
              },
              {
                objectId: `model-${i}-subtitle`,
                tag: "B1",
                label: `Model ${n} Subtitle`,
                preview: cleanText(m.subtitle),
                binding: { arrayItem: { prop: "models", index: i, subKeys: ["subtitle"] } },
              },
              {
                objectId: `model-${i}-intro`,
                tag: "B1",
                label: `Model ${n} Intro`,
                preview: cleanText(m.intro),
                binding: { arrayItem: { prop: "models", index: i, subKeys: ["intro"] } },
              },
              {
                objectId: `model-${i}-button`,
                tag: "BTN",
                label: `Model ${n} Button`,
                preview: cleanText(m.buttonLabel),
                binding: { arrayItem: { prop: "models", index: i, subKeys: ["buttonLabel"] } },
              },
            ],
          };
        }),
        createItem: (idx) => ({
          image: asset("/images/services/software-development/model-focused.png", 4096, 2731),
          title: `Execution\nModel ${idx + 1}`,
          subtitle: "Short summary of when to pick this model.",
          intro: "Explain how this execution model aligns with client roadmap goals.",
          benefitsTitle: "Key Benefits",
          benefits: [
            { title: "Predictable Delivery:", text: "Structured sprints and clear KPIs." },
          ],
          bestForTitle: "Best For",
          bestFor: ["Enterprise Platforms"],
          footerPrompt: "Ready to explore this model?",
          buttonLabel: "Let’s build together",
        }),
      });
      break;
    }

    case "serviceStrategyBanner": {
      pushPrimary("eyebrow", "PILL", "Eyebrow", cleanText(section.eyebrow), {
        fieldKeys: ["eyebrow"],
      });
      pushPrimary("heading", "H2", "Heading", cleanText(section.heading), {
        fieldKeys: ["heading"],
      });
      pushPrimary("text", "B1", "Body Copy", cleanText(section.text), { fieldKeys: ["text"] });
      pushPrimary("button", "BTN", "CTA Button", cleanText(section.buttonLabel), {
        fieldKeys: ["emailPlaceholder", "buttonLabel"],
      });
      pushPrimary("image", "IMG", "Strategy Banner Photo", fileLabel(section.image), {
        fieldKeys: ["image"],
      });
      break;
    }

    default: {
      for (const node of extractSectionLayers(section)) {
        primary.push(node);
        registerNode(node);
      }
      break;
    }
  }

  // Pair every primary photo (`image`, `flowImage`) and custom image/card extra item with its
  // separate editable Overlay (`OVL`) layer if not already registered.
  const existingIds = new Set(allNodes.map((n) => n.objectId));
  const withOverlays: LayerNode[] = [];
  for (const node of primary) {
    withOverlays.push(node);
    if (
      node.tag === "IMG" &&
      (node.objectId === "image" || node.objectId === "flowImage") &&
      !existingIds.has(`${node.objectId}-overlay`)
    ) {
      const ovNode: LayerNode = {
        objectId: `${node.objectId}-overlay`,
        tag: "OVL",
        label: `${node.label} Overlay`,
        preview: "Image overlay",
      };
      withOverlays.push(ovNode);
      registerNode(ovNode);
      existingIds.add(ovNode.objectId);
    }
  }
  primary.splice(0, primary.length, ...withOverlays);

  // Include any individual components inserted into this template section via `section.extraItems`.
  const extraItems = Array.isArray(section.extraItems)
    ? (section.extraItems as CustomBlockItem[])
    : [];
  for (const item of extraItems) {
    const node: LayerNode = {
      objectId: item.id,
      tag: customItemTag(item),
      label: customItemLabel(item),
      preview: customItemPreview(item),
      isExtraItem: true,
      children:
        item.kind === "image" || (item.kind === "card" && Boolean(item.image))
          ? [
              {
                objectId: `${item.id}-overlay`,
                tag: "OVL",
                label: `${customItemLabel(item)} Overlay`,
                preview: "Image overlay",
              },
            ]
          : undefined,
    };
    primary.push(node);
    registerNode(node);
    if (node.children) {
      for (const child of node.children) registerNode(child);
    }
  }

  // Respect custom per-section layer order when set by drag-and-drop in Layers.
  const customOrder = Array.isArray(section.layerOrder)
    ? (section.layerOrder as string[])
    : undefined;
  if (customOrder && customOrder.length > 0 && primary.length > 1) {
    const rank = (id: string, fallback: number) => {
      const idx = customOrder.indexOf(id);
      return idx >= 0 ? idx : customOrder.length + fallback;
    };
    const withIdx = primary.map((n, i) => ({ n, i }));
    withIdx.sort((a, b) => rank(a.n.objectId, a.i) - rank(b.n.objectId, b.i));
    primary.splice(0, primary.length, ...withIdx.map((x) => x.n));
  }

  return { primary, groups, allNodes };
}

export function getComponentStyle(
  section: Record<string, unknown>,
  objectId: string,
): ComponentStyleOverride {
  const map = section.componentStyles as ComponentStylesMap | undefined;
  return map?.[objectId] ?? {};
}

export function isLayerHidden(section: Record<string, unknown>, objectId: string): boolean {
  return getComponentStyle(section, objectId).hidden === true;
}

/** Drops unset / empty size, position & image-framing values (and the whole object when nothing is left). */
function pruneLayout(layout: ComponentLayout | undefined): ComponentLayout | undefined {
  if (!layout) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(layout)) {
    if (v === undefined || v === null || v === "" || v === false) continue;
    if (typeof v === "number" && !Number.isFinite(v)) continue;
    if (k === "imageScale" && v === 100) continue;
    out[k] = v;
  }
  if (out.imagePosX === 50 && out.imagePosY === 50) {
    delete out.imagePosX;
    delete out.imagePosY;
  }
  return Object.keys(out).length ? (out as ComponentLayout) : undefined;
}

/**
 * Updates `section.componentStyles[objectId]`, pruning empty/undefined keys and removing the
 * entry (or entire `componentStyles` map) when no overrides remain.
 */
export function updateComponentStyle<T extends Record<string, unknown>>(
  section: T,
  objectId: string,
  nextOverride: ComponentStyleOverride,
): T {
  const cleaned: ComponentStyleOverride = {};
  if (nextOverride.hidden) cleaned.hidden = true;
  if (nextOverride.typography) cleaned.typography = nextOverride.typography;
  if (nextOverride.fontWeight) cleaned.fontWeight = nextOverride.fontWeight;
  if (nextOverride.variant && nextOverride.variant !== "Default") {
    cleaned.variant = nextOverride.variant;
  }
  if (nextOverride.textColor) cleaned.textColor = nextOverride.textColor;
  if (nextOverride.highlightColor) cleaned.highlightColor = nextOverride.highlightColor;
  if (nextOverride.bgColor) cleaned.bgColor = nextOverride.bgColor;
  if (nextOverride.borderColor) cleaned.borderColor = nextOverride.borderColor;
  if (nextOverride.radius) cleaned.radius = nextOverride.radius;
  if (typeof nextOverride.borderRadius === "number" && Number.isFinite(nextOverride.borderRadius)) {
    cleaned.borderRadius = nextOverride.borderRadius;
  }
  if (nextOverride.align) cleaned.align = nextOverride.align;
  if (nextOverride.imageWidthMode) cleaned.imageWidthMode = nextOverride.imageWidthMode;
  if (nextOverride.imageHeightMode) cleaned.imageHeightMode = nextOverride.imageHeightMode;
  if (typeof nextOverride.imageHeight === "number" && Number.isFinite(nextOverride.imageHeight)) {
    cleaned.imageHeight = nextOverride.imageHeight;
  }
  if (nextOverride.imageFit) cleaned.imageFit = nextOverride.imageFit;
  if (
    typeof nextOverride.imageScale === "number" &&
    Number.isFinite(nextOverride.imageScale) &&
    nextOverride.imageScale !== 100
  ) {
    cleaned.imageScale = nextOverride.imageScale;
  }
  const hasCustomPos =
    (typeof nextOverride.imagePosX === "number" && nextOverride.imagePosX !== 50) ||
    (typeof nextOverride.imagePosY === "number" && nextOverride.imagePosY !== 50);
  if (hasCustomPos) {
    if (typeof nextOverride.imagePosX === "number" && Number.isFinite(nextOverride.imagePosX)) {
      cleaned.imagePosX = nextOverride.imagePosX;
    }
    if (typeof nextOverride.imagePosY === "number" && Number.isFinite(nextOverride.imagePosY)) {
      cleaned.imagePosY = nextOverride.imagePosY;
    }
  }
  if (nextOverride.shadow && nextOverride.shadow !== "none") cleaned.shadow = nextOverride.shadow;
  if (
    typeof nextOverride.opacity === "number" &&
    Number.isFinite(nextOverride.opacity) &&
    nextOverride.opacity < 100
  ) {
    cleaned.opacity = nextOverride.opacity;
  }
  for (const key of [
    "layout",
    "medium",
    "macbook",
    "laptop",
    "tabletLandscape",
    "tablet",
    "mobileLandscape",
    "mobile",
    "mobileSm",
  ] as const) {
    const layout = pruneLayout(nextOverride[key]);
    if (layout) cleaned[key] = layout;
  }

  const prevMap = (section.componentStyles as ComponentStylesMap | undefined) ?? {};
  const nextMap: Record<string, ComponentStyleOverride> = { ...prevMap };

  if (Object.keys(cleaned).length === 0) {
    delete nextMap[objectId];
  } else {
    nextMap[objectId] = cleaned;
  }

  const nextSection = { ...section } as Record<string, unknown>;
  if (Object.keys(nextMap).length === 0) {
    delete nextSection.componentStyles;
  } else {
    nextSection.componentStyles = nextMap;
  }
  return nextSection as T;
}

export function resetComponentStyle<T extends Record<string, unknown>>(
  section: T,
  objectId: string,
): T {
  return updateComponentStyle(section, objectId, {});
}

export function toggleLayerHidden<T extends Record<string, unknown>>(
  section: T,
  objectId: string,
): T {
  const prev = getComponentStyle(section, objectId);
  return updateComponentStyle(section, objectId, {
    ...prev,
    hidden: prev.hidden ? undefined : true,
  });
}
