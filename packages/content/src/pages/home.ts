import type { Page } from "@jp/schemas";
import { img } from "../media";
import { routes } from "../routes";
import { caseStudiesBlock, clientLogosBlock, contactBlock } from "./shared";

export const homePage: Page = {
  slug: "",
  seo: {
    title: "Jami Partners – Technology Execution Company",
    description:
      "Jami Partners is a future driven software firm offering software development, platform implementation and resource augmentation for enterprises, startups and consulting firms.",
  },
  sections: [
    {
      id: "hero",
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
    {
      id: "intro",
      type: "introPillars",
      heading:
        "Jami Partners is a future driven software firm serving clients in various industries offering technology services, products and teams.",
      subheading:
        "We thrive via mature engineering practices, effective product implementations and holistic approaches in team augmentation. We serve Large Enterprises, Startups, Consulting Firms and SMEs working closely as true partners delivering tailored solutions that exceed client expectations.",
      pillars: [
        {
          boxClass: "boxOne",
          icon: img("/assets/images/bor-tab-icon1.svg"),
          hoverIcon: img("/assets/images/bor-tab-icon1-color.svg"),
          title: "Software \nDevelopment",
          text: "We develop your product or solution customized to your needs and built using the most appropriate technology stacks and frameworks suited to your specific use case",
        },
        {
          boxClass: "boxtwo",
          icon: img("/assets/images/bor-tab-icon2.svg"),
          hoverIcon: img("/assets/images/bor-tab-icon2-color.svg"),
          title: "Platform \nImplementation",
          text: "We implement products and platforms through our team of functional and technical consultants working closely with the business teams ensuring final solutions aligned with business objectives",
        },
        {
          boxClass: "boxThree",
          icon: img("/assets/images/bor-tab-icon3.svg"),
          hoverIcon: img("/assets/images/bor-tab-icon3-color.svg"),
          title: "Resource \nAugmentation",
          text: "We provide experts with a bunch of differentiators where outsourced teams work like insourced teams",
        },
      ],
    },
    clientLogosBlock,
    {
      id: "practices",
      type: "practices",
      heading: "Some Of Our Highlighted Practices",
      items: [
        {
          image: img("/assets/images/featured-services/highlighted-practices-img1.jpg"),
          title: "AI Based \nDevelopment",
        },
        {
          image: img("/assets/images/featured-services/highlighted-practices-img3.jpg"),
          title: "Software\n Development",
        },
        {
          image: img("/assets/images/featured-services/highlighted-practices-img2.jpg"),
          title: "Salesforce\n Implementation",
        },
        {
          image: img("/assets/images/featured-services/highlighted-practices-img4.jpg"),
          title: "Design Studio - \nExperience Farms",
        },
        {
          image: img("/assets/images/featured-services/highlighted-practices-img5.jpg"),
          title: "LSEG Products\n / Platforms",
        },
        {
          image: img("/assets/images/featured-services/highlighted-practices-img6.jpg"),
          title: "Shariah Compliant Pool\n Management System",
          href: routes.pms,
          linkLabel: "Pool Management Systems",
        },
        {
          image: img("/assets/images/featured-services/highlighted-practices-img7.jpg"),
          title: "Biometric Product\n Suite",
          href: routes.biometric,
          linkLabel: "Biometric Suite",
        },
      ],
    },
    caseStudiesBlock,
    {
      id: "cta",
      type: "cta",
      text: "What are your technology challenges right now?",
      buttonLabel: "Let's Collaborate",
    },
    {
      id: "partners",
      type: "partnersNetwork",
      eyebrow: "A Global Network",
      heading: "Partnerships strengthening our offerings",
      text: "Our partners ecosystem boosts our depth in offering products, services and implementation capabilities across different industries and verticals. We work closely with our partners in delivering enhanced value to the clients bringing on board the required experience and expertise.",
      partnerButtonLabel: "Become A Partner",
      learnMore: { label: "Learn More", href: routes.clients },
      image: img("/assets/images/partners.png"),
    },
    {
      id: "join-team",
      type: "joinTeam",
      eyebrow: "Join Our Team — Shape The Future With Us",
      heading:
        "We are a growing team of professionals building technology for our clients with passion, focus and collaboration",
      text: "We take pride in our culture driven through a sense of ownership in each and every member of our team. We operate as global citizens working as partners amongst our teams and with our clients.",
      buttonLabel: "Join The Team",
    },
    contactBlock,
  ],
};
