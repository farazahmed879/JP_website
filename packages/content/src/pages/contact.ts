import type { Page } from "@jp/schemas";
import { caseStudiesBlock, clientLogosBlock } from "./shared";

export const contactPage: Page = {
  slug: "contact-us",
  seo: {
    title: "Contact Us",
    description:
      "Talk to Jami Partners about your project or technology goals. Headquartered at DTEC, Dubai Silicon Oasis, United Arab Emirates.",
  },
  sections: [
    {
      id: "banner",
      type: "pageBanner",
      variant: "whiteText contactBanner",
      background: "/assets/images/banners/contact-us.jpg",
      breadcrumb: { label: "Contact Us", className: "mt-4" },
      column: "col-sm-7",
      title: "We'd love to hear from you",
      text: "Send us a message, and we'll respond as soon as possible.",
    },
    {
      id: "form",
      type: "contactPageForm",
      heading: "Have A Project In Mind Or Looking For The Right Technology Partner?",
      text: "Tell us about your goals, or Let's discuss your business challenges, technology goals, or digital transformation initiatives. Complete the form, and we'll be in touch.",
      locationTitle: "Headquarters Location",
      address: "DTEC - Dubai Digital Park, Dubai Silicon Oasis, \nDubai, ",
      addressDesktop: "United Arab Emirates",
      addressMobile: "UAE",
      submitLabel: "Send Request",
    },
    clientLogosBlock,
    caseStudiesBlock,
  ],
};
