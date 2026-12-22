import type { PageContent, Section } from "@jp/schemas";
import { asset, createStarterSection, makeSectionId } from "./layers";

export type BlueprintId =
  | "jp-homepage"
  | "individual-service-product-platform"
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
    id: "individual-service-product-platform",
    name: "Individual Service Page - Product & Platform Development",
    category: "Services & Solutions",
    badge: "11 sections",
    defaultSlugPrefix: "services/",
    description:
      "Full Figma individual service template with hero & breadcrumbs, anchor tabs, Why Jami Partners pillars, CTA banner, challenges/solutions & benefits, Core Capabilities, case studies, Best Practices, 3-step approach, FAQ accordion, and contact form.",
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

    case "individual-service-product-platform": {
      const title = customTitle || "Product & Platform Development Engineered for Scale and Impact";
      return {
        seo: {
          title: customTitle || "Product & Platform Development – Jami Partners",
          description:
            "From complex enterprise platforms to high-performance SaaS products, Jami Partners develops scalable, robust, and secure digital solutions engineered for impact.",
        },
        sections: [
          {
            id: makeSectionId("serviceHero"),
            type: "serviceHero",
            crumbs: [
              { label: "Services", href: "/services" },
              { label: "Software Development", href: "/services?tab=tab1" },
              {
                label: customTitle || "Product & Platform Dev.",
                href: opts?.slug ? `/${opts.slug}` : "/services/product-platform-development",
              },
            ],
            eyebrow: "Let’s Build Your Digital Product",
            title,
            text: "From complex enterprise platforms to high-performance SaaS products, we develop scalable, robust, and secure digital solutions. We align technology with your strategic vision to drive growth and seamless market execution.",
            image: asset("/images/services/product-platform/hero-bg.png", 2752, 1536),
          },
          {
            id: makeSectionId("productNav"),
            type: "productNav",
            variant: "service",
            items: [
              { target: "why-jami-partners", label: "Why Jami Partners" },
              { target: "challenges-we-solve", label: "Challenges We Solve" },
              { target: "core-capabilities", label: "Core Capabilities" },
              { target: "best-practices", label: "Best Practices" },
              { target: "our-approach", label: "Our Approach" },
              { target: "faqs", label: "FAQs" },
            ],
          },
          {
            id: makeSectionId("serviceWhyPillars"),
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
                text: "Our agile execution models ensure rapid prototyping, testing, and deployment without compromising on quality or performance.",
              },
              {
                icon: asset("/images/services/product-platform/why-3-domain.svg", 39, 39),
                title: "Cross-Domain Expertise",
                text: "We leverage deep industry knowledge to design products that solve specific business challenges across fintech, retail, and enterprise sectors.",
              },
              {
                icon: asset("/images/services/product-platform/why-4-security.svg", 33, 35),
                title: "Uncompromising Security",
                text: "Enterprise-grade data protection, robust encryption, and strict compliance are embedded into every layer of your platform.",
              },
              {
                icon: asset("/images/services/product-platform/why-5-users.svg", 40, 40),
                title: "User-Centric Engineering",
                text: "We blend powerful backend architectures with intuitive, engaging front-end experiences to drive maximum user adoption.",
              },
              {
                icon: asset("/images/services/product-platform/why-6-ownership.svg", 39, 39),
                title: "End-to-End Ownership",
                text: "From initial concept and system design to post-launch optimization, we operate as a dedicated extension of your team.",
              },
            ],
          },
          {
            id: makeSectionId("serviceCtaBanner"),
            type: "serviceCtaBanner",
            image: asset("/images/services/product-platform/cta-thumb.png", 4096, 2731),
            heading: "Build Scalable Products That Drive Business Value with Jami Partners.",
            buttonLabel: "Lets Get Started",
          },
          {
            id: makeSectionId("serviceChallenges"),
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
              {
                title: "Delayed Product Launches",
                text: "Inefficient development cycles and scope creep resulting in missed deadlines and lost revenue.",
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
              {
                title: "Agile Sprint Execution",
                text: "Structured agile sprint cycles with transparent milestones that accelerate time-to-market without sacrificing quality.",
              },
            ],
            benefitIcon: asset("/images/services/product-platform/benefit-check.svg", 26, 28),
            benefits: [
              {
                title: "Market-Ready Innovation",
                text: "Rapidly deploy competitive, feature-rich products that resonate with your target audience and drive engagement.",
              },
              {
                title: "Seamless Interoperability",
                text: "Platforms designed to integrate flawlessly with your existing enterprise tools, databases, and third-party APIs.",
              },
              {
                title: "Reduced Technical Debt",
                text: "Clean, maintainable codebases that minimize long-term maintenance costs and significantly simplify future feature upgrades.",
              },
              {
                title: "Data-Driven Insights",
                text: "Built-in analytics and reporting capabilities to empower informed, strategic business decisions and optimize performance.",
              },
            ],
          },
          {
            id: makeSectionId("serviceCapabilities"),
            type: "serviceCapabilities",
            anchor: "core-capabilities",
            eyebrow: "End-to-End Product & Platform Development Services",
            heading: "Building Scalable, High-Performance Platforms for Enterprise Growth",
            tagline: "Innovate.\nIntegrate.\nScale.",
            caption: "The Services That\nDrive Your Success",
            items: [
              {
                title: "SaaS Product Development",
                text: "We engineer secure, multi-tenant SaaS platforms equipped with automated billing, user management, and seamless scalability for growing businesses.",
              },
              {
                title: "Custom Enterprise Platforms",
                text: "Custom-built, large-scale enterprise solutions designed to automate complex workflows, unify data, and boost operational efficiency across departments.",
              },
              {
                title: "API & Microservices Architecture",
                text: "We decouple monolithic systems into agile microservices, ensuring faster updates, stronger fault tolerance, and seamless third-party integrations.",
              },
              {
                title: "Cloud-Based Applications",
                text: "Leveraging AWS, Azure, and GCP, we develop resilient cloud-native applications engineered for high availability and cost-efficient scaling.",
              },
              {
                title: "MVP (Minimum Viable Product) Development",
                text: "Rapid prototyping and deployment of Minimum Viable Products to validate core features, accelerate launch, and gather real market feedback.",
              },
              {
                title: "POC (Proof of Concept) Development",
                text: "We swiftly build and test targeted prototypes to verify technical feasibility, reduce architectural risk, and confirm business viability before scaling.",
              },
              {
                title: "Product Modernization",
                text: "Upgrade outdated legacy platforms with modern technology stacks to improve speed, security, and usability without disrupting ongoing operations.",
              },
            ],
          },
          starter("caseStudies"),
          {
            id: makeSectionId("serviceBestPractices"),
            type: "serviceBestPractices",
            anchor: "best-practices",
            eyebrow: "Engineering Best Practices for Platform Success",
            heading: "Built For Resilience, Scalability, And Uninterrupted Performance",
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
              {
                title: "High-Availability Cloud Infrastructure",
                text: "Utilizing AWS, Azure, and GCP to guarantee maximum uptime and resilient platform performance under peak loads.",
              },
              {
                title: "Proactive Security & Encryption",
                text: "Embedding advanced data protection protocols and vulnerability scanning directly into the development lifecycle.",
              },
              {
                title: "Domain-Driven Design",
                text: "Structuring complex enterprise data and business logic cleanly so platforms remain maintainable as requirements evolve.",
              },
              {
                title: "Proactive Performance Monitoring",
                text: "Utilizing advanced telemetry and logging to track system health and resolve bottlenecks in real-time.",
              },
            ],
          },
          {
            id: makeSectionId("serviceProcess"),
            type: "serviceProcess",
            anchor: "our-approach",
            eyebrow: "Three Steps To A Market-Leading Product",
            heading: "Strategy, Engineering, and Continuous Evolution",
            image: asset("/images/services/product-platform/approach-team.png", 2752, 1536),
            buttonLabel: "Schedule A Call",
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
          },
          {
            id: makeSectionId("serviceFaqs"),
            type: "serviceFaqs",
            anchor: "faqs",
            heading: "FAQs",
            items: [
              {
                question: "How Do You Ensure The Platform Can Scale As Our User Base Grows?",
                answer:
                  "We utilize cloud-native architectures, microservices, and load-tested databases to ensure your platform handles increased traffic without performance degradation.",
              },
              {
                question: "Can You Integrate Our Product With Existing Legacy Systems?",
                answer:
                  "Absolutely. We specialize in building API-first layers and middleware that securely connect modern products with legacy enterprise systems and third-party tools.",
              },
              {
                question: "What Is The Typical Timeline For Custom Software Development?",
                answer:
                  "MVP builds typically take 10–14 weeks depending on scope and integrations, while full enterprise platforms are delivered in structured agile release milestones.",
              },
              {
                question: "Do You Provide Post-Launch Support And Maintenance?",
                answer:
                  "Yes. We offer ongoing monitoring, performance optimization, security patching, and feature evolution to secure long-term platform reliability.",
              },
              {
                question: "Who Owns The Source Code Once The Product Is Finished?",
                answer:
                  "You retain 100% ownership of all source code, documentation, and intellectual property upon project completion and final settlement.",
              },
              {
                question: "How Do You Handle Security And Compliance?",
                answer:
                  "We embed end-to-end encryption, role-based access controls, and automated security audits while adhering to industry-standard compliance frameworks.",
              },
            ],
          },
          {
            id: makeSectionId("contactBlock"),
            type: "contactBlock",
            heading: "Ready To Build The Platform That Drives Your Future?",
            text: "Whether you are launching a new enterprise product, scaling a SaaS platform, or modernizing legacy systems, Jami Partners delivers the execution excellence you need.",
            image: asset("/images/services/product-platform/contact-emblem.svg", 104, 106),
            submitLabel: "Send Request",
          },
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
