import type { Page } from "@jp/schemas";
import { img } from "../media";
import { caseStudiesBlock } from "./shared";

const tabIcon = (n: number) => img(`/uploads/2026/05/tab-icon${n}.svg`);

export const servicesPage: Page = {
  slug: "services",
  seo: {
    title: "Services",
    description:
      "Software development, enterprise platform implementation and resource augmentation: Jami Partners engineers technology from idea to execution.",
  },
  sections: [
    {
      id: "banner",
      type: "pageBanner",
      variant: "whiteText",
      background: "/assets/images/banners/banner-service.jpg",
      breadcrumb: { label: "Services", bold: true },
      column: "col-sm-7",
      alignCenter: true,
      eyebrow: "From Ideas To Execution —",
      title: "Engineering the Future Through Technology",
      text: "At Jami Partners we cover a wide array of services covering software development, platform implementation and resource augmentation",
      buttonLabel: "Let's Build the Future Together",
    },
    {
      id: "tabs",
      type: "serviceTabs",
      heading: "Tailored technology solutions for every business need",
      tabs: [
        {
          key: "tab1",
          label: "Software Development",
          icon: img("/assets/images/bor-tab-icon1.png"),
          activeIcon: img("/assets/images/bor-tab-icon1-color.png"),
          heading:
            "Digital innovation & technology development services\nfor scalable business growth",
          text: "We develop scalable digital solutions, from AI-powered applications to fintech platforms, ensuring seamless integrations and user-centric designs. Our technology expertise helps businesses stay ahead in a fast-evolving digital landscape.",
          itemIcon: tabIcon(1),
          itemTag: "span",
          items: [
            "Product/Platform Development ",
            "Web & Mobile App Development",
            "Design Studio",
            "AI Use Case Development",
            "Fintech Platforms",
            "LSEG Integrations",
            "E-Commerce Solutions",
            "Cloud and Infrastructure",
          ],
        },
        {
          key: "tab2",
          label: "Platform Implementation",
          icon: img("/assets/images/bor-tab-icon2.png"),
          activeIcon: img("/assets/images/bor-tab-icon2-color.png"),
          heading: "Enterprise platform implementation &\ndigital transformation solutions",
          text: "We implement and customize enterprise platforms, CRM, ERP, and low-code solutions to enhance business productivity and operational efficiency while ensuring scalability and security.",
          itemIcon: tabIcon(2),
          itemTag: "a",
          items: [
            "Salesforce Implementation",
            "Drupal Implementations",
            "MS Dynamics Solutions",
            "Odoo ERP Solutions",
            "Zoho Implementations",
            "Azure Implementations",
            "DevOps",
          ],
        },
        {
          key: "tab3",
          label: "Resource Augmentation",
          icon: img("/assets/images/bor-tab-icon3.png"),
          activeIcon: img("/assets/images/bor-tab-icon3-color.png"),
          heading: "Tech talent & resource augmentation\nfor business scalability",
          text: "We provide highly skilled technology professionals through tailored outsourcing solutions, ensuring flexibility, efficiency, and expertise to drive business success.",
          itemIcon: tabIcon(3),
          itemTag: "a",
          items: [
            "Team Outsourcing",
            "Functional Consultants",
            "Technical Consultants",
            "Managed Services",
          ],
        },
      ],
    },
    {
      id: "strategy",
      type: "focusBanner",
      background: "/uploads/2026/09/focused-img-client-partners.jpg",
      heading: "Let’s define the right execution strategy together",
      text: "Not sure which model suits your project? \nLet’s discuss your goals and help you \nchoose the best execution path \nfor maximum impact.",
      button: { label: "Schedule A Strategy Call", popup: "general" },
    },
    caseStudiesBlock,
    {
      id: "contact",
      type: "contactBlock",
      heading: "Ready to Solve Your Biggest\n Business Challenges?",
      text: "Whether you need scalable technology, seamless platform integrations, or expert teams, Jami Partners ensures execution that meets your business goals. Let's make it happen.",
      image: img("/assets/images/form-logo.png"),
      submitLabel: "Send Request",
    },
  ],
};
