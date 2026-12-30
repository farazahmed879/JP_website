import type { Page } from "@jp/schemas";
import { img } from "../media";
import { contactBlock } from "./shared";

const t = (file: string) => img(`/assets/images/touchless-images/${file}`);
const item = (file: string, label: string) => ({ icon: t(file), label });

export const biometricPage: Page = {
  slug: "products/biometric-suite",
  seo: {
    title: "Biometric Suite",
    description:
      "Touchless Secure: contactless 4-finger biometric verification, facial liveness checking and CNIC OCR as a mobile SDK for NADRA-aligned digital onboarding.",
  },
  sections: [
    {
      id: "banner",
      type: "productBanner",
      crumbs: ["Products", "Biometric Suite"],
      variant: "whiteText touchLessInfo",
      background: "/assets/images/touchless-images/banner-touchless.jpg",
      logo: t("banner-fingerprint-text.png"),
      eyebrow: "Biometric Product Suite",
      byline: "Jami Partners",
    },
    {
      id: "nav",
      type: "productNav",
      items: [
        { target: "about", label: "About Touchless Secure" },
        { target: "overview", label: "Overview" },
        { target: "market", label: "Market Gap" },
        { target: "integrated", label: "Integrated Solutions" },
        { target: "touchless", label: "Touchless Secure Clients" },
      ],
    },
    {
      id: "about",
      type: "productIntro",
      anchor: "about",
      column: "col-sm-6",
      eyebrow: "Touchless Secure - Biometric Product Suite",
      heading: "Contactless identity verification built for regulated digital onboarding",
      text: "Touchless Secure delivers a mobile-first biometric verification experience that replaces physical identity checks with secure, touch-free validation. Designed in alignment with NADRA requirements, it integrates biometric intelligence and national identity verification to support fast, compliant, and scalable onboarding journeys.",
      image: t("ban-bot-img.png"),
      features: [
        {
          icon: t("icon-security01.png"),
          title: "4 Fingers Verification",
          points: [
            "AI based recognition & segmentation",
            "Connect national database real-time",
            "NFIQ2 based finger assessment",
          ],
        },
        {
          icon: t("icon-security02.png"),
          title: "Facial Verification & Liveness",
          points: [
            "Facial landmarks detection with NADRA",
            "Dynamic liveness matching scenarios",
            "Matching live face with ID photo",
          ],
        },
        {
          icon: t("icon-security03.png"),
          title: "ID OCR Reading",
          points: [
            "Auto read/fill data from ID card",
            "Capture/Save pic & signature",
            "Capture/Save card image",
          ],
        },
      ],
      note: "Mobile SDK to embed in your mobile app doing **real-time identity matching** in your customer onboarding journey.",
    },
    {
      id: "trusted",
      type: "logoRow",
      title: "Trusted By:",
      logos: [1, 2, 3, 4, 5].map((n) => t(`trusted-img${n}.png`)),
    },
    {
      id: "overview",
      type: "moduleCards",
      anchor: "overview",
      eyebrow: "Overview - Touchless Secure",
      heading: "Our solution, offers organizations 3 Powerful AI Based Modules ",
      cards: [
        {
          title: "NADRA Four Finger Verification System\n in Your Mobile App",
          text: "Verification and registration process for your valued customers while they are relaxing in their homes or working at offices.",
        },
        {
          title: "CNIC Data Extraction (OCR)\n in Your Mobile App",
          text: "It eases users by extracting relevant information from their smart ID cards through our AI based solution.",
        },
        {
          title: "Facial Verification & Liveness Checking\n  in Your Mobile App",
          text: "Institutions can verify users by checking their facial features & checking their dynamic liveness.",
        },
      ],
    },
    {
      id: "market",
      type: "challengeCards",
      anchor: "market",
      eyebrow: "Existing Challenges in Digital Identity Verification",
      cards: [
        {
          icon: t("icon-challanges1.png"),
          title: "Market Gap",
          text: "Jami Partners recognized a market gap and introduced contactless biometric registration and ID verification system. Through careful analysis, we identified several areas where improvements could be made to meet the needs of customers and enhance their verification experience.",
        },
        {
          icon: t("icon-challanges2.png"),
          title: "Customer-Centric",
          text: "We conducted an extensive market research to understand the pain points and requirements of the customers. We discovered that users value convenience and ease-of-use. As a result, **Touchless Secure** was designed to provide a seamless and intuitive user experience, allowing customers to register themselves effortlessly without a touch or any physical contact.",
        },
        {
          icon: t("icon-challanges3.png"),
          title: "Improved Usability",
          text: "**Touchless Secure** was developed to be compatible with a wide range of smartphone models, making it accessible to a broader customer segment.",
        },
        {
          icon: t("icon-challanges4.png"),
          title: "Competitive Pricing",
          text: "We recognized that pricing plays a crucial role in market penetration and customer adoption. To address this, we optimized the development processes of **Touchless Secure,** enabling us to offer a cost-effective solution without compromising the quality and performance. Our competitive pricing strategy aims to make contactless onboarding accessible to a wider customer base.",
        },
      ],
    },
    {
      id: "integrated",
      type: "fingerprintFeatures",
      anchor: "integrated",
      image: t("finger-print.png"),
      eyebrow: "Touchless Secure - 4 Finger Biometric Verification",
      heading: "Biometric verification in your mobile app",
      text: "Onboard new customers instantly through your mobile app\n by verifying finger's scan with NADRA.",
      groups: [
        {
          title: "Features Include",
          items: [
            item("finger-print-icon1.png", "Easy SDK"),
            item("finger-print-icon2.png", "Customer\n Support"),
            item("finger-print-icon3.png", "Fast & Reliable\n Capture"),
            item("finger-print-icon4.png", "Integration with\n iOS & Android"),
            item("finger-print-icon5.png", "Effective Price"),
            item("finger-print-icon6.png", "Nadra Based\n Verification"),
          ],
        },
        {
          title: "Technical Aspects",
          items: [
            item("finger-print-icon7.png", "AI Based Image\n Capturing"),
            item("finger-print-icon8.png", "Best Pre-Processing\n Techniques"),
          ],
        },
        { items: [item("finger-print-icon9.png", "NFIQ Based\n Quality Assessment")] },
      ],
    },
    {
      id: "touchless",
      type: "faceFeatures",
      anchor: "touchless",
      image: t("face-lock.png"),
      eyebrow: "Touchless Secure - Facial Verification / Liveness Checking",
      heading: "Facial verification & liveness checking in your mobile app",
      text: "Verify users with confidence: Our AI-powered technology combines facial recognition with dynamic liveness checking into your mobile app for state-of-the-art user authentication. Our solution is available as a software development kit (SDK) which will be incorporated in your existing mobile app.",
      listTitle: "Features Include",
      items: [
        item("face-icon01.png", "AI-Powered\n Facial Recognition"),
        item("face-icon04.png", "Fast & Reliable\n Capture"),
        item("face-icon02.png", "Integration with\n iOS & Android"),
        item("face-icon05.png", "Pre-Processing\n Techniques"),
        item("face-icon03.png", "Dynamic Liveness\n Checking"),
      ],
    },
    {
      id: "flow",
      type: "imageBlock",
      className: "verificationSec",
      eyebrow: "Flow of Biometric Verification",
      image: t("steps.png"),
    },
    {
      id: "ocr",
      type: "ocrFeatures",
      eyebrow: "Touchless Secure - OCR",
      heading: "CNIC data extraction in your mobile app",
      text: "Our AI based Smart Card Solution eases users by extracting relevant information from their smart ID cards through OCR. Our solution is available as a software development kit (SDK) which will be incorporated in your existing mobile app.",
      image: t("mobile-cnic.png"),
      features: {
        title: "Features Include",
        items: [
          item("ocr-icon1.png", "Easy SDK\n Integration"),
          item("ocr-icon2.png", "Real-time Text\n Extraction"),
          item("ocr-icon3.png", "Auto Focus\n & Capture"),
          item("tech-img3.png", "Customer\n Support"),
        ],
      },
      technical: {
        title: "Technical Aspects",
        items: [
          item("tech-img1.png", "AI Based Image\n & Text Capture"),
          item("tech-img2.png", "Pre-Processing\n Methods"),
          item("tech-img4.png", "Quality Image\n Filtering"),
          item("tech-img5.png", "Comprehensive\n SDK Documentation"),
        ],
      },
      flowTitle: "Flow of Data Extraction",
      flowImage: t("data-flow.png"),
    },
    {
      id: "case-studies",
      type: "productStats",
      eyebrow: "Touchless Secure - Implementation Case Studies",
      heading:
        "Successful large-scale deployments across\n leading Pakistani financial institutions",
      text: "Touchless Secure has been successfully implemented across multiple leading regulated financial entities to support secure, touch-free digital onboarding. The solution is deployed within NBP Funds, UBL Funds, MCB Funds, ABL Funds, and Alfalah Investments. Enabling faster identity verification, reduced operational overhead, and consistent NADRA-aligned compliance at scale.",
      image: t("bank-images1.png"),
      stats: [
        { value: "500%", label: "Onboarding\nTime Reduction" },
        { value: "3x", label: "Faster Identity\nVerification" },
        { value: "100%", label: "Decrease in\nManual Touchpoints" },
        { value: "43%", label: "Operational\nCost Reduction" },
        { value: "+87%", label: "Nadra Success\nVerification" },
        { value: "99%", label: "Uptime and\nAccuracy" },
      ],
    },
    contactBlock,
  ],
};
