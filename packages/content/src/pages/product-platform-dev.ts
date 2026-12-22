import type { Page } from "@jp/schemas";
import { img } from "../media";
import { caseStudiesBlock } from "./shared";

const svcImg = (file: string, alt?: string) =>
  img(`/images/services/product-platform/${file}`, alt);

export const productPlatformDevPage: Page = {
  slug: "services/product-platform-development",
  seo: {
    title: "Product & Platform Development – Jami Partners",
    description:
      "From complex enterprise platforms to high-performance SaaS products, Jami Partners develops scalable, robust, and secure digital solutions engineered for impact.",
  },
  sections: [
    {
      id: "service-hero",
      type: "serviceHero",
      crumbs: [
        { label: "Services", href: "/services" },
        { label: "Software Development", href: "/services?tab=tab1" },
        { label: "Product & Platform Dev.", href: "/services/product-platform-development" },
      ],
      eyebrow: "Let’s Build Your Digital Product",
      title: "Product & Platform Development Engineered for Scale and Impact",
      text: "From complex enterprise platforms to high-performance SaaS products, we develop scalable, robust, and secure digital solutions. We align technology with your strategic vision to drive growth and seamless market execution.",
      image: svcImg("hero-bg.png", "Abstract geometric product architecture backdrop"),
    },
    {
      id: "service-nav",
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
      id: "why-jami",
      type: "serviceWhyPillars",
      anchor: "why-jami-partners",
      eyebrow: "Your Partner for Enterprise-Grade Product Development",
      heading: "Engineering Excellence, Strategic Alignment, and Scalable Execution",
      pillars: [
        {
          icon: svcImg("why-1-architecture.svg", "Architecture icon"),
          title: "Future-Ready Architecture",
          text: "We build modular, extensible platforms designed to evolve and scale seamlessly with your growing business demands.",
        },
        {
          icon: svcImg("why-2-speed.svg", "Speed icon"),
          title: "Accelerated Time-to-Market",
          text: "Our agile execution models ensure rapid prototyping, testing, and deployment without compromising on quality or performance.",
        },
        {
          icon: svcImg("why-3-domain.svg", "Domain expertise icon"),
          title: "Cross-Domain Expertise",
          text: "We leverage deep industry knowledge to design products that solve specific business challenges across fintech, retail, and enterprise sectors.",
        },
        {
          icon: svcImg("why-4-security.svg", "Security icon"),
          title: "Uncompromising Security",
          text: "Enterprise-grade data protection, robust encryption, and strict compliance are embedded into every layer of your platform.",
        },
        {
          icon: svcImg("why-5-users.svg", "User-centric icon"),
          title: "User-Centric Engineering",
          text: "We blend powerful backend architectures with intuitive, engaging front-end experiences to drive maximum user adoption.",
        },
        {
          icon: svcImg("why-6-ownership.svg", "Ownership icon"),
          title: "End-to-End Ownership",
          text: "From initial concept and system design to post-launch optimization, we operate as a dedicated extension of your team.",
        },
      ],
    },
    {
      id: "mid-cta",
      type: "serviceCtaBanner",
      image: svcImg("cta-thumb.png", "Engineering team collaborating on scalable products"),
      heading: "Build Scalable Products That Drive Business Value with Jami Partners.",
      buttonLabel: "Lets Get Started",
    },
    {
      id: "challenges",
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
      benefitIcon: svcImg("benefit-check.svg", "Benefit checkmark"),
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
      id: "capabilities",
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
    caseStudiesBlock,
    {
      id: "best-practices",
      type: "serviceBestPractices",
      anchor: "best-practices",
      eyebrow: "Engineering Best Practices for Platform Success",
      heading: "Built For Resilience, Scalability, And Uninterrupted Performance",
      image: svcImg("best-practices.png", "Engineering team reviewing platform architecture"),
      itemIcon: svcImg("practice-check.svg", "Practice checkmark"),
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
      id: "our-approach",
      type: "serviceProcess",
      anchor: "our-approach",
      eyebrow: "Three Steps To A Market-Leading Product",
      heading: "Strategy, Engineering, and Continuous Evolution",
      image: svcImg("approach-team.png", "Jami Partners engineering specialists collaborating"),
      buttonLabel: "Schedule A Call",
      steps: [
        {
          icon: svcImg("step-1-discover.svg", "Discover icon"),
          title: "1. Discover & Architect",
          text: "Define business goals, technical architecture, and a clear product roadmap aligned with growth targets.",
        },
        {
          icon: svcImg("step-2-engineer.svg", "Engineer icon"),
          title: "2. Engineer & Validate",
          text: "Build iteratively in agile sprints with rigorous QA, API integration, and security validation.",
        },
        {
          icon: svcImg("step-3-deploy.svg", "Deploy icon"),
          title: "3. Deploy & Optimize",
          text: "Launch seamlessly into production, monitor live metrics, and continuously evolve features with user data.",
        },
      ],
    },
    {
      id: "faqs",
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
      id: "contact",
      type: "contactBlock",
      heading: "Ready To Build The Platform That Drives Your Future?",
      text: "Whether you are launching a new enterprise product, scaling a SaaS platform, or modernizing legacy systems, Jami Partners delivers the execution excellence you need.",
      image: svcImg("contact-emblem.svg", "Jami Partners emblem"),
      submitLabel: "Send Request",
    },
  ],
};
