import type { Page } from "@jp/schemas";
import { img } from "../media";
import { caseStudiesBlock } from "./shared";

const catImg = (file: string, alt?: string) =>
  img(`/images/services/software-development/${file}`, alt);

export const softwareDevelopmentPage: Page = {
  slug: "services/software-development",
  seo: {
    title: "Software Development Services – Jami Partners",
    description:
      "From AI-powered applications to high-performance platforms, Jami Partners builds scalable, secure digital solutions engineered for business growth.",
  },
  sections: [
    {
      id: "cat-hero",
      type: "serviceCategoryHero",
      crumbs: [
        { label: "Services", href: "/services" },
        { label: "Software Development", href: "/services/software-development" },
      ],
      eyebrow: "Innovate & Build Future-Ready Digital Solutions",
      title: "Transform Ideas into Scalable Technology",
      text: "From AI-powered applications to high-performance platforms, we build technology that drives growth, enhances user experiences, and ensures future scalability. Let’s bring your vision to life.",
      image: catImg("hero-bg.png", "Digital globe and enterprise engineering visualization"),
    },
    {
      id: "sub-services",
      type: "serviceSubServices",
      anchor: "sub-services",
      categoryIcon: catImg("category-icon.svg", "Software Development icon"),
      categoryName: "Software\nDevelopment",
      eyebrow: "Innovate, Build, and Scale with Custom Technology Solutions",
      heading: "Digital Innovation & Technology Development Services For Scalable\nBusiness Growth",
      text: "We develop scalable digital solutions, from AI-powered applications to fintech platforms, ensuring seamless integrations and user-centric designs. Our technology expertise helps businesses stay ahead in a fast-evolving digital landscape.",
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
          title: "AI Use Case\nDevelopment",
          text: "AI-driven solutions, including machine learning, NLP, and automation to optimize operations and decision-making.",
          linkLabel: "Learn More",
          href: "/services",
        },
        {
          title: "Fintech Platforms",
          text: "Secure and scalable fintech solutions for digital payments, lending, trading, and regulatory compliance.",
          linkLabel: "Learn More",
          href: "/services",
        },
        {
          title: "LSEG Integrations",
          text: "Seamless integrations with London Stock Exchange Group (LSEG) platforms for real-time financial data processing.",
          linkLabel: "Learn More",
          href: "/services",
        },
        {
          title: "E-Commerce Solutions",
          text: "Robust platforms for industry-specific needs, including digital marketplaces, automation, and analytics-driven solutions.",
          linkLabel: "Learn More",
          href: "/services",
        },
        {
          title: "Cloud and Infrastructure",
          text: "Scalable cloud architectures, DevOps automation, and resilient infrastructure engineered for high availability and performance.",
          linkLabel: "Learn More",
          href: "/services",
        },
        {
          title: "Design Studio",
          text: "UI/UX design, branding, and interactive prototypes to create engaging and intuitive digital experiences.",
          linkLabel: "Learn More",
          href: "/services",
        },
        {
          title: "Custom Salla Storefront",
          text: "Tailored Salla E-Commerce storefront engineering, custom themes, and seamless regional payment and logistics integrations.",
          linkLabel: "Learn More",
          href: "/services",
        },
      ],
    },
    {
      id: "bridging-gap",
      type: "serviceCategoryGradient",
      anchor: "challenges-we-solve",
      gradientTheme: "software-blue",
      eyebrow: "Bridging the Gap Between Ideas & Execution",
      heading: "Building Scalable,\nHigh-Performance\nDigital Solutions That\nDrives Growth",
      highlightIcon: catImg("gradient-check.svg", "Checkmark icon"),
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
        {
          title: "Security & Compliance Risks",
          text: "Vulnerabilities in applications leading to data threats.",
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
        {
          title: "Enterprise-Grade Security & Compliance",
          text: "Ensuring data protection and industry-standard compliance.",
        },
      ],
    },
    {
      id: "split-cta",
      type: "serviceSplitCta",
      image: catImg("split-cta.png", "Engineer working on scalable software architecture"),
      eyebrow: "Turn Challenges into Scalable Digital Solutions",
      heading: "Let’s Build Technology That Grows with Your Business",
      text: "Struggling with slow development, scalability, or security? Our expert-driven approach ensures future-ready, high-performance applications tailored to your needs. Let’s bring your vision to life.",
      buttonLabel: "Start Your Project Today",
    },
    {
      id: "execution-models",
      type: "serviceExecutionModels",
      anchor: "execution-models",
      eyebrow: "Execution Models Tailored for Your Digital Success",
      heading: "Structured or Scalable — Choose the\nRight Path for Your Development Needs",
      models: [
        {
          image: catImg("model-focused.png", "Focused Execution engineering team"),
          title: "Focused\nExecution",
          subtitle: "One-time application development, MVP builds,\nand feature enhancements.",
          intro:
            "When you need a high-impact solution within a fixed scope, our Focused Execution Model ensures precision, predictability, and timely delivery. We follow a structured roadmap, aligning with your objectives while maintaining agility for seamless execution.",
          benefitsTitle: "Key Benefits",
          benefits: [
            {
              title: "Fixed Scope & Timelines:",
              text: "Clear milestones ensure predictable results and transparent delivery.",
            },
            {
              title: "Structured Governance:",
              text: "Defined scope, sprint deliverables, and rigorous quality assurance at every phase.",
            },
            {
              title: "Rapid Time-to-Value:",
              text: "Streamlined engineering sprints focused on launching business-critical outcomes fast.",
            },
          ],
          bestForTitle: "Best For",
          bestFor: [
            "Enterprise Web & Mobile Applications",
            "MVP & Prototype Development",
            "Feature Enhancements & Upgrades",
            "Fixed-Scope AI & Automation Solutions",
            "Short-Term Product Development",
          ],
          footerPrompt: "Need a structured,\nhigh-impact solution?",
          buttonLabel: "Let’s build it together",
        },
        {
          image: catImg("model-adaptive.png", "Adaptive Growth dedicated engineering squad"),
          title: "Adaptive\nGrowth",
          subtitle: "AI-driven platforms, SaaS products,\nand enterprise-scale development.",
          intro:
            "When technology needs to evolve continuously, our Adaptive Growth Model provides the flexibility to scale and innovate without limitations. We work as an extension of your team, ensuring agility in execution and long-term strategic impact.",
          benefitsTitle: "Key Benefits",
          benefits: [
            {
              title: "Scalable Development Teams:",
              text: "Expand engineering capacity seamlessly as your roadmap evolves.",
            },
            {
              title: "Continuous Delivery & Iteration:",
              text: "Ongoing releases, cloud optimization, and data-driven product evolution.",
            },
            {
              title: "Dedicated Long-Term Ownership:",
              text: "Embedded specialists aligned directly with your product vision and KPIs.",
            },
          ],
          bestForTitle: "Best For",
          bestFor: [
            "Scalable SaaS & AI-Driven Platforms",
            "Continuous Application Development",
            "Enterprise Product Lifecycle Management",
            "Cloud & Microservices Architecture",
            "Future-Proof Software Development",
          ],
          footerPrompt: "Looking for a long-term\nexecution partner?",
          buttonLabel: "Let’s scale together",
        },
      ],
    },
    {
      id: "strategy-banner",
      type: "serviceStrategyBanner",
      eyebrow: "From Concept to Scalable Digital Excellence",
      heading: "Let’s Build Technology That Powers Your Business Growth",
      text: "Whether you need a structured development approach or continuous product evolution, we ensure seamless execution that meets your goals. Let’s turn your ideas into reality.",
      emailPlaceholder: "Business email",
      buttonLabel: "Schedule A Strategy Call",
      image: catImg("strategy-cta.png", "Technology strategy consultation"),
    },
    caseStudiesBlock,
    {
      id: "contact",
      type: "contactBlock",
      heading: "Ready to Solve Your Biggest\nBusiness Challenges?",
      text: "Whether you need scalable technology, seamless platform integrations, or expert teams, Jami Partners ensures execution that meets your business goals. Let’s make it happen.",
      image: img("/images/services/product-platform/contact-emblem.svg", "Jami Partners emblem"),
      submitLabel: "Send Request",
    },
  ],
};
