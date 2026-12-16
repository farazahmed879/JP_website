import type { Page } from "@jp/schemas";
import { img } from "../media";
import { contactBlock } from "./shared";

export const idcPage: Page = {
  slug: "products/idc-adaptor",
  seo: {
    title: "IDC Adaptor",
    description:
      "Islamic Deal Connect (IDC) Adaptor: enterprise integration software connecting FX trading and Islamic dealing platforms with core banking systems.",
  },
  sections: [
    {
      id: "banner",
      type: "productBanner",
      crumbs: ["Products", "IDC Adaptor"],
      variant: "whiteText touchLessInfo idcBanner",
      background: "/assets/images/banners/idc.jpg",
      eyebrow: "Dynamic Integration in banking. Redefined",
      title: "Islamic Deal Connect (IDC) Adaptor",
      byline: "Jami Partners",
    },
    {
      id: "nav",
      type: "productNav",
      items: [
        { target: "overview", label: "Overview" },
        { target: "services", label: "Services" },
        { target: "clientele", label: "Clientele" },
      ],
    },
    {
      id: "overview",
      type: "productIntro",
      anchor: "overview",
      variant: "idcPage",
      column: "col-sm-7",
      eyebrow: "Dynamic Integration In Banking. Redefined",
      heading:
        "IDC Adaptor is an Enterprise Integration software built to integrate FX Trading and Islamic Dealing platforms with the Core Banking systems.",
      text: "It provides the ease of deployment, platform independence, integration with the diversified backend middleware infrastructures and customization. Currently handling FIX, TOF and XML protocols from the provider side whereas providing the transformed data to almost all formats to the consumer side. The adaptor handles variety of conventional and Islamic deal types in both FX and Money Market. The growing need of Islamic trades integration makes the adapter an attractive choice for every Bank in the Middle East market.",
    },
    {
      id: "services",
      type: "idcServices",
      anchor: "services",
      eyebrow: "Services Provided",
      items: [
        { icon: img("/assets/images/idc-service-icon1.png"), label: "Software \nDevelopment" },
        { icon: img("/assets/images/idc-service-icon2.png"), label: "Admin Control \nDevelopment" },
        { icon: img("/assets/images/idc-service-icon3.png"), label: "Integration & \nTesting" },
        { icon: img("/assets/images/idc-service-icon4.png"), label: "User Guide & \nTech Docs" },
      ],
      image: img("/assets/images/idc-services.png"),
    },
    {
      id: "clientele",
      type: "imageBlock",
      anchor: "clientele",
      className: "idcClientele",
      eyebrow: "Clientele - Banks In Middle East",
      image: img("/assets/images/idc-clientele.png"),
      size: { width: 960, height: 234 },
    },
    contactBlock,
  ],
};
