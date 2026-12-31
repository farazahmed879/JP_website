import type { CaseStudy, ClientLogo } from "@jp/schemas";
import { img } from "./media";

/**
 * Collections shared by several pages. Phase 3 moves them to MongoDB (admin: Case studies,
 * Client logos). Order matches the live site.
 */

export const caseStudies: CaseStudy[] = [
  {
    id: "lending-hub",
    client: "The Lending\nHub",
    image: img("/assets/images/post-img/post-img1.jpg"),
    title: "Fintech Platform For P2P \nBorrowing / Lending",
    summary:
      "Built a digital lending platform for a SAMA-regulated fintech firm, integrating 10+ external services, virtual wallets, and secure banking connections for seamless transactions.",
    pdfUrl: "/uploads/2026/07/Jami-Partner-The-Lending-Hub-Casestudy.pdf",
  },
  {
    id: "fii-healthy-longevity",
    client: "FII Institute",
    image: img("/assets/images/post-img/post-img3.jpg"),
    title: "Healthy Longevity Compass Navigator",
    summary:
      "Healthy Longevity Compass Navigator is a public website created by FII Institute. They conducted a global survey through their partners McKinsey Health. The site was then designed and developed to showcase the data in charts and infographics available to public.",
    pdfUrl: "/uploads/2026/07/JP-FII-Healthy-Longitivity.pdf",
  },
  {
    id: "biometric-suite",
    client: "BIOMETRIC SUITE",
    image: img("/assets/images/post-img/post-img2.jpg"),
    title: "Contactless Digital Onboarding Across Regulated Institutions",
    summary:
      "Delivered a mobile-first, contactless biometric verification solution for regulated financial institutions, enabling secure digital onboarding with NADRA-aligned compliance, and faster & accurate identity verification.",
    pdfUrl: "/uploads/2026/07/JP-Biometric-Suite-Casestudy.pdf",
  },
  {
    id: "fii-future-of-work",
    client: "FII Institute",
    image: img("/assets/images/post-img/post-img4.jpg"),
    title: "Future Of Work Compass Navigator",
    summary:
      "Future of Work Navigator is a public website created by FII Institute. It is based on global research and surveys conducted to understand the evolving workforce, emerging technologies, skills, and employment trends shaping the future of work.",
    pdfUrl: "/uploads/2026/07/FII-Future-Of-Work.pdf",
  },
];

export const clientLogos: ClientLogo[] = [
  { id: "logo-22", image: img("/uploads/2026/07/22.png") },
  { id: "logo-21", image: img("/uploads/2026/07/21.png") },
  { id: "logo-20", image: img("/uploads/2026/07/20.png") },
  { id: "logo-19", image: img("/uploads/2026/07/19.png") },
  { id: "logo-18", image: img("/uploads/2026/07/18.png") },
  { id: "logo-16", image: img("/uploads/2026/07/16.png") },
  { id: "logo-15", image: img("/uploads/2026/07/15.png") },
  { id: "logo-17", image: img("/uploads/2026/07/17.png") },
  { id: "logo-14", image: img("/uploads/2026/07/14.png") },
  { id: "logo-13", image: img("/uploads/2026/07/13.png") },
  { id: "logo-12", image: img("/uploads/2026/07/12.png") },
  { id: "logo-11", image: img("/uploads/2026/07/11.png") },
  { id: "logo-10", image: img("/uploads/2026/07/10.png") },
  { id: "logo-09", image: img("/uploads/2026/07/09.png") },
  { id: "logo-08", image: img("/uploads/2026/07/08.png") },
  { id: "logo-client-08", image: img("/uploads/2026/05/client-08.png") },
  { id: "logo-logo1", image: img("/uploads/2026/05/logo1.png") },
  { id: "logo-logo2", image: img("/uploads/2026/05/logo2.png") },
  { id: "logo-logo3", image: img("/uploads/2026/05/logo3.png") },
  { id: "logo-logo4", image: img("/uploads/2026/05/logo4.png") },
  { id: "logo-logo5", image: img("/uploads/2026/05/logo5.png") },
  { id: "logo-logo-4", image: img("/uploads/2025/05/logo-4.png") },
];
