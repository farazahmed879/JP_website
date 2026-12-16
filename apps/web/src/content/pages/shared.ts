import type { SectionOf } from "@jp/schemas";
import { img } from "../media";

/** Sections that appear with identical content on several pages of the live site. */

export const caseStudiesBlock: SectionOf<"caseStudies"> = {
  id: "case-studies",
  type: "caseStudies",
  heading: "Success stories that speak for themselves",
};

export const clientLogosBlock: SectionOf<"clientLogos"> = {
  id: "clients",
  type: "clientLogos",
  eyebrow: "Trusted By Our Prestigious Clients",
  heading: "Serving businesses across the globe",
};

/** On every page except Contact Us. */
export const contactBlock: SectionOf<"contactBlock"> = {
  id: "contact",
  type: "contactBlock",
  heading: "Partner With Us For \nYour Next Big Move",
  text: "We believe in turning ideas into reality and we're ready to join your journey. Reach out to us and let's start discussing your project.",
  image: img("/assets/images/form-logo.png"),
  submitLabel: "Send Request",
};
