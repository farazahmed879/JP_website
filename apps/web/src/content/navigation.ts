import type { Navigation } from "@jp/schemas";
import { routes } from "./routes";

/**
 * Header, mega-menus and footer, copied from the live site.
 * Labels differ slightly between the menu and the footer on the live site (e.g. "DepOps" vs
 * "DevOps"); kept as-is for the exact copy. Editable in the admin from Phase 4.
 */
export const navigation: Navigation = {
  mainNav: [
    { label: "Services", href: routes.services, megaMenu: "services" },
    { label: "Products", megaMenu: "products" },
    { label: "Clients & Partners", href: routes.clients },
    { label: "Our Company", href: routes.company },
    { label: "Contact Us", href: routes.contact },
    { label: "Get In Touch", popup: "generalForm" },
  ],

  servicesMenu: [
    {
      title: "Software Development",
      href: `${routes.services}?tab=tab1`,
      items: [
        "Product & Platform Dev.",
        "Web & Mobile App Dev.",
        "AI Use Case Development",
        "Fintech Platforms",
        "LSEG Integrations",
        "E-Commerce Solutions",
        "Design Studio",
        "Cloud and Infrastructure",
      ],
    },
    {
      title: "Platform Implementations",
      href: `${routes.services}?tab=tab2`,
      items: [
        "Salesforce Implementation",
        "Zoho Implementation",
        "Drupal Implementation",
        "MS Dynamics Implementation",
        "Odoo Implementation",
        "Azure Implementation",
        "DepOps",
      ],
    },
    {
      title: "Resource Augmentation",
      href: `${routes.services}?tab=tab3`,
      items: [
        "Team Outsourcing",
        "Functional Consultants",
        "Technical Consultants",
        "Managed Services",
      ],
    },
  ],

  productsMenu: [
    [
      {
        title: "Biometric Suite",
        href: routes.biometric,
        summary:
          "Secure mobile SDK for identity verification with fingerprint matching, and ID OCR for seamless authentication.",
      },
      {
        title: "AI Chatbot",
        hidden: true,
        summary:
          "Optimize workforce allocation with a smart platform that streamlines talent pooling and resource distribution.",
      },
    ],
    [
      {
        title: "Pool Management System",
        href: routes.pms,
        summary:
          "AI-powered workflow automation to optimize supply chain operations and improve inventory efficiency.",
      },
      {
        title: "AI Surveillance",
        hidden: true,
        summary:
          "Seamless banking integration tool for FX trading and Islamic banking, supporting multiple financial protocols.",
      },
    ],
    [
      {
        title: "IDC Adaptor",
        href: routes.idc,
        summary:
          "Automate business processes with AI-driven workflows for better efficiency and reduced manual effort.",
      },
      {
        title: "Ai Based Contact Center Solution",
        hidden: true,
        summary:
          "AI-powered workflow automation to optimize supply chain operations and improve inventory efficiency.",
      },
    ],
  ],

  footer: {
    serviceGroups: [
      {
        title: "Software Development",
        href: `${routes.services}?tab=tab1`,
        items: [
          "Product & Platform Dev",
          "AI Use Case Development",
          "LSEG Integrations",
          "Web & Mobile App Dev.",
          "Fintech Platforms",
          "eCommerce Solutions",
          "Design Studio",
          "Cloud and Infrastructure",
        ],
      },
      {
        title: "Platform Implementation",
        href: `${routes.services}?tab=tab2`,
        items: [
          "Salesforce Implementation",
          "Odoo Implementation",
          "Drupal Implementation",
          "Zoho Implementation",
          "MS Dynamics Implementation",
          "Azure Implementation",
          "DevOps",
        ],
      },
      {
        title: "Resource Augmentation",
        href: `${routes.services}?tab=tab3`,
        items: [
          "Team Outsourcing",
          "Functional Consultants",
          "Technical Consultants",
          "Managed Services",
        ],
      },
    ],
    productLists: [
      [
        { label: "Biometric Suite", href: routes.biometric },
        { label: "Pool Management", href: routes.pms },
      ],
      [{ label: "IDC Adaptor", href: routes.idc }],
    ],
    companyLists: [
      [
        { label: "About Us", href: routes.company },
        { label: "Clients & Partners", href: routes.clients },
      ],
      [{ label: "Contact Us", href: routes.contact }],
    ],
    copyrightName: "JAMI PARTNERS",
    phone: "+971 501 472 614",
    email: "info@jamipartners.com",
  },
};
