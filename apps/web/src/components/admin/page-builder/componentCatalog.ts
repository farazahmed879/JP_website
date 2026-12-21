import type { CustomBlockItem, CustomBlockSection } from "@jp/schemas";
import type { LayerTag } from "./layers";

export type ComponentCategory =
  "Text & Lists" | "Media" | "Actions & Interactive" | "Layout & Content";

export const COMPONENT_CATEGORIES: readonly ComponentCategory[] = [
  "Text & Lists",
  "Media",
  "Actions & Interactive",
  "Layout & Content",
];

export type ComponentPreset = {
  id: string;
  label: string;
  tag: LayerTag;
  category: ComponentCategory;
  description: string;
  createItem: () => CustomBlockItem;
};

export function makeComponentId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export const COMPONENT_CATALOG: readonly ComponentPreset[] = [
  // Text & Lists
  {
    id: "text-h1",
    label: "Heading H1",
    tag: "H1",
    category: "Text & Lists",
    description: "Large page display headline using IBM Plex Sans H1 scale.",
    createItem: () => ({
      id: makeComponentId("h1"),
      kind: "text",
      level: "h1",
      text: "Build resilient digital products faster",
    }),
  },
  {
    id: "text-h2",
    label: "Heading H2",
    tag: "H2",
    category: "Text & Lists",
    description: "Primary section heading with site typography and alignment.",
    createItem: () => ({
      id: makeComponentId("h2"),
      kind: "text",
      level: "h2",
      text: "Engineered for enterprise scale",
    }),
  },
  {
    id: "text-h3",
    label: "Heading H3",
    tag: "H2",
    category: "Text & Lists",
    description: "Subsection or feature heading for structured layouts.",
    createItem: () => ({
      id: makeComponentId("h3"),
      kind: "text",
      level: "h3",
      text: "Key architectural capabilities",
    }),
  },
  {
    id: "text-body1",
    label: "Body 1 (Lead)",
    tag: "B1",
    category: "Text & Lists",
    description: "Large 20px lead paragraph for section introductions.",
    createItem: () => ({
      id: makeComponentId("b1"),
      kind: "text",
      level: "body1",
      text: "We combine mature engineering practices, tailored product implementations, and dedicated squads to accelerate your roadmap.",
    }),
  },
  {
    id: "text-body2",
    label: "Body 2 (Paragraph)",
    tag: "B1",
    category: "Text & Lists",
    description: "Standard 16px body paragraph for supporting copy.",
    createItem: () => ({
      id: makeComponentId("b2"),
      kind: "text",
      level: "body2",
      text: "Add detailed supporting copy, technical context, or customer outcomes here. Adjust typography, weight, alignment, and colors in the inspector.",
    }),
  },
  {
    id: "list-check",
    label: "List (Bullet / Number / Check)",
    tag: "NOTE",
    category: "Text & Lists",
    description: "Structured bulleted, numbered, or green checkmark list.",
    createItem: () => ({
      id: makeComponentId("list"),
      kind: "list",
      style: "check",
      items: [
        "End-to-end architecture and engineering delivery",
        "Cloud-native scalability with strict security compliance",
        "Dedicated technical leadership and SLA support",
      ],
    }),
  },

  // Media
  {
    id: "image",
    label: "Image",
    tag: "IMG",
    category: "Media",
    description: "Image layer with Fixed / Fill / Hug sizing, radius, shadow, opacity & border.",
    createItem: () => ({
      id: makeComponentId("img"),
      kind: "image",
      image: {
        src: "/assets/images/featured-services/highlighted-practices-img1.jpg",
        width: 1200,
        height: 675,
        alt: "Showcase image",
      },
      alt: "Showcase image",
      widthMode: "fill",
      widthPx: 640,
      heightMode: "hug",
      heightPx: 360,
      objectFit: "cover",
      radiusPx: 16,
      shadow: "md",
      opacity: 100,
      borderWidth: 0,
    }),
  },

  // Actions & Interactive
  {
    id: "button",
    label: "Button",
    tag: "BTN",
    category: "Actions & Interactive",
    description:
      "CTA button with hover states and page, popup form, PDF, external, or email links.",
    createItem: () => ({
      id: makeComponentId("btn"),
      kind: "button",
      label: "Get In Touch",
      style: "primary",
      size: "md",
      icon: "none",
      iconPosition: "right",
      action: "popup",
      popupForm: "general",
      href: "/contact-us",
      hoverEffect: "lift",
    }),
  },
  {
    id: "button-icon",
    label: "Button with Icon",
    tag: "BTN",
    category: "Actions & Interactive",
    description: "Action button with configurable left/right icon, hover state, and link action.",
    createItem: () => ({
      id: makeComponentId("btn"),
      kind: "button",
      label: "Explore Services",
      style: "primary",
      size: "md",
      icon: "arrow-right",
      iconPosition: "right",
      action: "page",
      href: "/services",
      hoverEffect: "lift",
    }),
  },
  {
    id: "tabs",
    label: "Tabs",
    tag: "CARD",
    category: "Actions & Interactive",
    description: "Interactive tabbed content panels with Pill, Underline, or Boxed styles.",
    createItem: () => ({
      id: makeComponentId("tabs"),
      kind: "tabs",
      tabStyle: "pill",
      tabAlign: "left",
      defaultTab: 0,
      tabs: [
        {
          id: makeComponentId("tab"),
          label: "Strategy & Discovery",
          heading: "Align technology with business outcomes",
          body: "We map requirements, architecture trade-offs, and delivery milestones before writing the first line of production code.",
        },
        {
          id: makeComponentId("tab"),
          label: "Engineering Delivery",
          heading: "Production-grade software built to scale",
          body: "Cross-functional squads ship tested, observable, and maintainable systems with transparent sprint velocity.",
        },
        {
          id: makeComponentId("tab"),
          label: "Managed Evolution",
          heading: "Continuous optimization and SLA support",
          body: "Post-launch telemetry, security patching, and iterative feature delivery keep your platform ahead of demand.",
        },
      ],
    }),
  },
  {
    id: "accordion",
    label: "Accordion / FAQ",
    tag: "CARD",
    category: "Actions & Interactive",
    description: "Collapsible FAQ or specification rows with smooth expand/collapse.",
    createItem: () => ({
      id: makeComponentId("acc"),
      kind: "accordion",
      openFirst: true,
      items: [
        {
          id: makeComponentId("row"),
          title: "How quickly can a dedicated team onboard?",
          body: "Core engineering pods typically kick off discovery within 5 to 10 business days, aligned to your timezone and tooling.",
        },
        {
          id: makeComponentId("row"),
          title: "Can you integrate with our existing cloud stack?",
          body: "Yes — we work directly inside your AWS, Azure, GCP, or on-premise environments following your CI/CD and security controls.",
        },
      ],
    }),
  },

  // Layout & Content
  {
    id: "card",
    label: "Content Card",
    tag: "CARD",
    category: "Layout & Content",
    description: "Structured card with optional badge, title, copy, image, radius & shadow.",
    createItem: () => ({
      id: makeComponentId("card"),
      kind: "card",
      badge: "Featured",
      title: "Enterprise Platform Modernization",
      body: "Re-architect legacy monoliths into resilient, cloud-ready services with zero downtime migration.",
      ctaLabel: "Learn more",
      ctaHref: "/services",
      radiusPx: 16,
      shadow: "sm",
    }),
  },
  {
    id: "callout",
    label: "Quote / Callout",
    tag: "NOTE",
    category: "Layout & Content",
    description: "Highlighted editorial quote or callout banner with brand accent bar.",
    createItem: () => ({
      id: makeComponentId("quote"),
      kind: "callout",
      text: "Jami Partners delivered our core platform ahead of schedule while raising our internal engineering bar.",
      author: "Enterprise Technology Director",
    }),
  },
  {
    id: "badge",
    label: "Badge / Eyebrow Pill",
    tag: "PILL",
    category: "Layout & Content",
    description: "Compact status or section eyebrow pill in Brand, Neutral, Blue, or Amber.",
    createItem: () => ({
      id: makeComponentId("badge"),
      kind: "badge",
      label: "Enterprise Capabilities",
      tone: "brand",
    }),
  },
  {
    id: "stats",
    label: "Metrics / Stats Row",
    tag: "CARD",
    category: "Layout & Content",
    description: "Responsive row of KPI metrics with large brand-colored values.",
    createItem: () => ({
      id: makeComponentId("stats"),
      kind: "stats",
      items: [
        { id: makeComponentId("st"), value: "99.9%", label: "Production Uptime" },
        { id: makeComponentId("st"), value: "50+", label: "Enterprise Deployments" },
        { id: makeComponentId("st"), value: "24/7", label: "Engineering Support" },
      ],
    }),
  },
  {
    id: "divider",
    label: "Divider Line",
    tag: "NOTE",
    category: "Layout & Content",
    description: "Horizontal solid or dashed rule to visually separate content blocks.",
    createItem: () => ({
      id: makeComponentId("div"),
      kind: "divider",
      thickness: 1,
      lineStyle: "solid",
      color: "#e2e5e0",
    }),
  },
  {
    id: "spacer",
    label: "Spacer",
    tag: "NOTE",
    category: "Layout & Content",
    description: "Adjustable vertical spacing block between components.",
    createItem: () => ({
      id: makeComponentId("spc"),
      kind: "spacer",
      heightPx: 40,
    }),
  },
];

export function createCustomBlockSection(initialItem?: CustomBlockItem): CustomBlockSection {
  return {
    id: makeComponentId("custom"),
    type: "customBlock",
    title: "Custom Section",
    container: "standard",
    layout: "stack",
    align: "left",
    gap: 20,
    paddingY: 64,
    items: initialItem ? [initialItem] : [],
  };
}

export function customItemTag(item: CustomBlockItem): LayerTag {
  switch (item.kind) {
    case "text":
      if (item.level === "h1") return "H1";
      if (item.level === "h2" || item.level === "h3") return "H2";
      return "B1";
    case "image":
      return "IMG";
    case "button":
      return "BTN";
    case "badge":
      return "PILL";
    case "list":
    case "callout":
    case "divider":
    case "spacer":
      return "NOTE";
    case "tabs":
    case "accordion":
    case "card":
    case "stats":
      return "CARD";
  }
}

export function customItemLabel(item: CustomBlockItem): string {
  switch (item.kind) {
    case "text":
      return item.level === "h1"
        ? "Heading H1"
        : item.level === "h2"
          ? "Heading H2"
          : item.level === "h3"
            ? "Heading H3"
            : item.level === "body1"
              ? "Body 1"
              : "Body 2";
    case "list":
      return "List";
    case "image":
      return "Image";
    case "button":
      return item.icon !== "none" ? "Button (Icon)" : "Button";
    case "tabs":
      return "Tabs";
    case "accordion":
      return "Accordion";
    case "card":
      return "Card";
    case "callout":
      return "Callout";
    case "badge":
      return "Badge";
    case "stats":
      return "Metrics Row";
    case "divider":
      return "Divider";
    case "spacer":
      return "Spacer";
  }
}

export function customItemPreview(item: CustomBlockItem): string {
  const clip = (s: string) => {
    const clean = s.replace(/\s+/g, " ").trim();
    return clean.length > 48 ? `${clean.slice(0, 48)}…` : clean;
  };
  switch (item.kind) {
    case "text":
      return clip(item.text) || customItemLabel(item);
    case "list":
      return `${item.items.length} ${item.style} items`;
    case "image":
      return item.alt || item.image.src.split("/").pop() || "Image";
    case "button":
      return clip(item.label) || "Button";
    case "tabs":
      return `${item.tabs.length} tabs`;
    case "accordion":
      return `${item.items.length} items`;
    case "card":
      return clip(item.title) || "Card";
    case "callout":
      return clip(item.text) || "Callout";
    case "badge":
      return clip(item.label) || "Badge";
    case "stats":
      return `${item.items.length} metrics`;
    case "divider":
      return `${item.thickness ?? 1}px ${item.lineStyle}`;
    case "spacer":
      return `${item.heightPx}px`;
  }
}
