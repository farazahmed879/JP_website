"use client";

import type { ComponentStylesMap, CustomBlockItem, CustomButtonIcon, SectionOf } from "@jp/schemas";
import Link from "next/link";
import { type CSSProperties, useState } from "react";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { cx } from "@/lib/cx";
import { inspectable } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";

type CustomPropStyle = CSSProperties & Record<`--${string}`, string>;

function ButtonIconSvg({ icon }: { icon: CustomButtonIcon }) {
  switch (icon) {
    case "none":
      return null;
    case "chevron-right":
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="m6 3.5 4.5 4.5L6 12.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "arrow-right":
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M3 8h10M9 4l4 4-4 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "download":
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M8 2.5v7.5m0 0-3-3m3 3 3-3M3 12.5h10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "external":
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M6.5 3.5H4a1 1 0 0 0-1 1V12a1 1 0 0 0 1 1h7.5a1 1 0 0 0 1-1V9.5M9.5 3h3.5v3.5M13 3 7.5 8.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "mail":
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <rect
            x="2"
            y="3.5"
            width="12"
            height="9"
            rx="1.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="m2.5 4.5 5.5 4 5.5-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "phone":
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M4.2 2.5h2l1 3-1.4 1.1a8.5 8.5 0 0 0 3.6 3.6L10.5 8.8l3 1v2a1.2 1.2 0 0 1-1.2 1.2A9.8 9.8 0 0 1 3 3.7a1.2 1.2 0 0 1 1.2-1.2z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "plus":
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M8 3v10M3 8h10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case "check":
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="m3.2 8.4 3.1 3.1 6.5-6.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

const POPUP_TRIGGER_CLASS = {
  general: "generalFormBtn",
  partner: "partnerFormBtn",
  career: "JoinOurTeamBtn",
} as const;

function resolveButtonLink(item: Extract<CustomBlockItem, { kind: "button" }>): {
  href: string;
  external: boolean;
  popupClass?: string;
} {
  const raw = (item.href ?? "").trim();
  switch (item.action) {
    case "popup":
      return {
        href: "#",
        external: false,
        popupClass: POPUP_TRIGGER_CLASS[item.popupForm ?? "general"],
      };
    case "pdf": {
      const safe = /^(\/(?!\/)|https?:\/\/)/i.test(raw) ? raw : "#";
      return { href: safe, external: true };
    }
    case "external": {
      const safe = /^https?:\/\//i.test(raw) ? raw : raw ? `https://${raw}` : "#";
      return { href: safe, external: true };
    }
    case "email": {
      const addr = raw.replace(/^mailto:/i, "");
      const subj = item.emailSubject?.trim()
        ? `?subject=${encodeURIComponent(item.emailSubject.trim())}`
        : "";
      return { href: addr ? `mailto:${addr}${subj}` : "#", external: false };
    }
    case "phone": {
      const num = raw.replace(/^tel:/i, "").replace(/[^\d+()\-\s]/g, "");
      return { href: num ? `tel:${num}` : "#", external: false };
    }
    case "anchor": {
      const id = raw.replace(/^#/, "");
      return { href: id ? `#${id}` : "#", external: false };
    }
    case "page":
    default: {
      const path = raw.startsWith("/") ? raw : raw ? `/${raw}` : "/";
      return { href: path, external: Boolean(item.openInNewTab) };
    }
  }
}

function CustomTabsView({
  item,
  componentStyles,
  preview,
}: {
  item: Extract<CustomBlockItem, { kind: "tabs" }>;
  componentStyles: ComponentStylesMap | undefined;
  preview: boolean;
}) {
  const initialIdx =
    item.defaultTab >= 0 && item.defaultTab < item.tabs.length ? item.defaultTab : 0;
  const [activeIdx, setActiveIdx] = useState(initialIdx);
  const safeIdx = activeIdx < item.tabs.length ? activeIdx : 0;
  const activeTab = item.tabs[safeIdx];

  const accentStyle: CustomPropStyle | undefined = item.accentColor
    ? { "--jp-cb-accent": item.accentColor }
    : undefined;

  const binding = inspectable(componentStyles, item.id, "Tabs", preview, {
    className: cx(
      "jp-cb-tabs",
      `jp-cb-tabs--${item.tabStyle}`,
      `jp-cb-tabs--align-${item.tabAlign}`,
    ),
    style: accentStyle,
  });
  if (binding.omit) return null;

  return (
    <div {...binding.props}>
      <div className="jp-cb-tablist" role="tablist">
        {item.tabs.map((tab, idx) => {
          const isSelected = idx === safeIdx;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={cx("jp-cb-tabbtn", isSelected && "is-active")}
              onClick={() => setActiveIdx(idx)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {activeTab && (
        <div className="jp-cb-tabpanel" role="tabpanel">
          {activeTab.heading && <h3 className="jp-cb-tabheading">{activeTab.heading}</h3>}
          {activeTab.body && (
            <p className="jp-cb-tabbody">
              <Lines text={activeTab.body} />
            </p>
          )}
          {activeTab.ctaLabel && activeTab.ctaHref && (
            <Link href={activeTab.ctaHref} className="jp-cb-tabcta">
              {activeTab.ctaLabel} <ButtonIconSvg icon="chevron-right" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function CustomAccordionView({
  item,
  componentStyles,
  preview,
}: {
  item: Extract<CustomBlockItem, { kind: "accordion" }>;
  componentStyles: ComponentStylesMap | undefined;
  preview: boolean;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(
    item.openFirst && item.items.length > 0 ? 0 : null,
  );
  const binding = inspectable(componentStyles, item.id, "Accordion", preview, {
    className: "jp-cb-acc",
  });
  if (binding.omit) return null;

  return (
    <div {...binding.props}>
      {item.items.map((row, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={row.id} className={cx("jp-cb-acc-item", isOpen && "is-open")}>
            <button
              type="button"
              className="jp-cb-acc-head"
              aria-expanded={isOpen}
              onClick={() => setOpenIdx(isOpen ? null : idx)}
            >
              <span>{row.title}</span>
              <span className="jp-cb-acc-icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" width="20" height="20" fill="none">
                  <rect
                    x="1.5"
                    y="1.5"
                    width="17"
                    height="17"
                    rx="4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M10 13.75V6.25M6.75 9.5L10 6.25l3.25 3.25"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </button>
            {isOpen && (
              <div className="jp-cb-acc-body">
                <p>
                  <Lines text={row.body} />
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function renderItem(
  item: CustomBlockItem,
  componentStyles: ComponentStylesMap | undefined,
  preview: boolean,
) {
  switch (item.kind) {
    case "text": {
      const labelMap = {
        h1: "Heading H1",
        h2: "Heading H2",
        h3: "Heading H3",
        body1: "Body 1",
        body2: "Body 2",
      } as const;
      const binding = inspectable(componentStyles, item.id, labelMap[item.level], preview, {
        className: `jp-cb-text jp-cb-text--${item.level}`,
      });
      if (binding.omit) return null;
      const content = <Lines text={item.text} />;
      if (item.level === "h1") return <h1 {...binding.props}>{content}</h1>;
      if (item.level === "h2") return <h2 {...binding.props}>{content}</h2>;
      if (item.level === "h3") return <h3 {...binding.props}>{content}</h3>;
      return <p {...binding.props}>{content}</p>;
    }

    case "list": {
      const binding = inspectable(componentStyles, item.id, "List", preview, {
        className: cx("jp-cb-list", `jp-cb-list--${item.style}`),
      });
      if (binding.omit) return null;
      const Tag = item.style === "number" ? "ol" : "ul";
      return (
        <Tag {...binding.props}>
          {item.items.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </Tag>
      );
    }

    case "image": {
      const wrapStyle: CSSProperties = {
        width:
          item.widthMode === "fixed" && item.widthPx
            ? `${item.widthPx}px`
            : item.widthMode === "hug"
              ? "fit-content"
              : "100%",
        maxWidth: "100%",
        opacity: item.opacity !== undefined ? item.opacity / 100 : undefined,
      };
      const frameStyle: CSSProperties = {
        width: item.widthMode === "hug" ? "auto" : "100%",
        height: item.heightMode === "fixed" && item.heightPx ? `${item.heightPx}px` : "auto",
        borderRadius: `${item.radiusPx ?? 0}px`,
        border:
          item.borderWidth && item.borderWidth > 0
            ? `${item.borderWidth}px solid ${item.borderColor || "#d0d5cd"}`
            : undefined,
      };
      const posX = item.imagePosX ?? 50;
      const posY = item.imagePosY ?? 50;
      const scale = item.imageScale ?? 100;
      const imgStyle: CSSProperties = {
        width: item.widthMode === "hug" ? "auto" : "100%",
        height: item.heightMode === "fixed" && item.heightPx ? "100%" : "auto",
        objectFit: item.objectFit,
        ...(item.imagePosX !== undefined || item.imagePosY !== undefined || scale !== 100
          ? {
              objectPosition: `${posX}% ${posY}%`,
              transformOrigin: `${posX}% ${posY}%`,
              ...(scale !== 100 ? { transform: `scale(${scale / 100})` } : {}),
            }
          : {}),
      };
      const binding = inspectable(componentStyles, item.id, "Image", preview, {
        className: cx("jp-cb-imgwrap", `jp-cb-imgwrap--${item.widthMode}`),
        style: wrapStyle,
      });
      if (binding.omit) return null;
      return (
        <figure {...binding.props}>
          <div
            className={cx(
              "jp-cb-imgframe",
              item.shadow !== "none" && `jp-cb-shadow-${item.shadow}`,
            )}
            style={frameStyle}
          >
            <Img
              image={item.image}
              alt={item.alt ?? item.image.alt ?? ""}
              className="jp-cb-img"
              style={imgStyle}
            />
            <ImageOverlay
              componentStyles={componentStyles}
              objectId={`${item.id}-overlay`}
              label="Image Overlay"
              preview={preview}
            />
          </div>
          {item.caption && <figcaption className="jp-cb-figcaption">{item.caption}</figcaption>}
        </figure>
      );
    }

    case "button": {
      const { href, external, popupClass } = resolveButtonLink(item);
      const hoverStyle: CustomPropStyle = {};
      if (item.hoverBgColor) hoverStyle["--jp-btn-hbg"] = item.hoverBgColor;
      if (item.hoverTextColor) hoverStyle["--jp-btn-hcolor"] = item.hoverTextColor;
      if (item.hoverBorderColor) hoverStyle["--jp-btn-hborder"] = item.hoverBorderColor;

      const binding = inspectable(componentStyles, item.id, "Button", preview, {
        className: cx(
          "jp-cb-btn",
          `jp-cb-btn--${item.style}`,
          `jp-cb-btn--${item.size}`,
          item.hoverEffect !== "none" && `jp-cb-btn--hover-${item.hoverEffect}`,
          item.hoverBgColor && "has-hbg",
          item.hoverTextColor && "has-hcolor",
          item.hoverBorderColor && "has-hborder",
          popupClass,
        ),
        style: Object.keys(hoverStyle).length > 0 ? hoverStyle : undefined,
      });
      if (binding.omit) return null;

      const iconEl = item.icon !== "none" ? <ButtonIconSvg icon={item.icon} /> : null;
      const inner = (
        <>
          {item.iconPosition === "left" && iconEl}
          <span>{item.label}</span>
          {item.iconPosition !== "left" && iconEl}
        </>
      );

      const useNextLink = item.action === "page" && !external && href.startsWith("/");
      return (
        <div className="jp-cb-btnwrap">
          {useNextLink ? (
            <Link href={href} {...binding.props}>
              {inner}
            </Link>
          ) : (
            <a
              href={href}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              {...binding.props}
            >
              {inner}
            </a>
          )}
        </div>
      );
    }

    case "tabs":
      return <CustomTabsView item={item} componentStyles={componentStyles} preview={preview} />;

    case "accordion":
      return (
        <CustomAccordionView item={item} componentStyles={componentStyles} preview={preview} />
      );

    case "card": {
      const cardStyle: CSSProperties = {
        borderRadius: `${item.radiusPx ?? 16}px`,
      };
      const binding = inspectable(componentStyles, item.id, "Card", preview, {
        className: cx("jp-cb-card", item.shadow !== "none" && `jp-cb-shadow-${item.shadow}`),
        style: cardStyle,
      });
      if (binding.omit) return null;
      const cardPosX = item.imagePosX ?? 50;
      const cardPosY = item.imagePosY ?? 50;
      const cardScale = item.imageScale ?? 100;
      const cardImgStyle: CSSProperties | undefined =
        item.imagePosX !== undefined || item.imagePosY !== undefined || cardScale !== 100
          ? {
              objectPosition: `${cardPosX}% ${cardPosY}%`,
              transformOrigin: `${cardPosX}% ${cardPosY}%`,
              ...(cardScale !== 100 ? { transform: `scale(${cardScale / 100})` } : {}),
            }
          : undefined;
      return (
        <article {...binding.props}>
          {item.image && (
            <div className="jp-cb-card-media">
              <Img image={item.image} alt={item.image.alt ?? item.title} style={cardImgStyle} />
              <ImageOverlay
                componentStyles={componentStyles}
                objectId={`${item.id}-overlay`}
                label="Card Image Overlay"
                preview={preview}
              />
            </div>
          )}
          <div className="jp-cb-card-body">
            {item.badge && <span className="jp-cb-badge jp-cb-badge--brand">{item.badge}</span>}
            <h3 className="jp-cb-card-title">{item.title}</h3>
            <p className="jp-cb-card-text">
              <Lines text={item.body} />
            </p>
            {item.ctaLabel && item.ctaHref && (
              <Link href={item.ctaHref} className="jp-cb-tabcta">
                {item.ctaLabel} <ButtonIconSvg icon="chevron-right" />
              </Link>
            )}
          </div>
        </article>
      );
    }

    case "callout": {
      const style: CustomPropStyle | undefined = item.accentColor
        ? { "--jp-cb-accent": item.accentColor }
        : undefined;
      const binding = inspectable(componentStyles, item.id, "Callout", preview, {
        className: "jp-cb-callout",
        style,
      });
      if (binding.omit) return null;
      return (
        <blockquote {...binding.props}>
          <p>
            <Lines text={item.text} />
          </p>
          {item.author && <footer>— {item.author}</footer>}
        </blockquote>
      );
    }

    case "badge": {
      const binding = inspectable(componentStyles, item.id, "Badge", preview, {
        className: cx("jp-cb-badge", `jp-cb-badge--${item.tone}`),
      });
      if (binding.omit) return null;
      return (
        <div className="jp-cb-badgewrap">
          <span {...binding.props}>{item.label}</span>
        </div>
      );
    }

    case "stats": {
      const binding = inspectable(componentStyles, item.id, "Metrics Row", preview, {
        className: "jp-cb-stats",
      });
      if (binding.omit) return null;
      return (
        <div {...binding.props}>
          {item.items.map((stat) => (
            <div key={stat.id} className="jp-cb-stat">
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </div>
          ))}
        </div>
      );
    }

    case "divider": {
      const binding = inspectable(componentStyles, item.id, "Divider", preview, {
        className: "jp-cb-divider",
        style: {
          borderTopWidth: `${item.thickness ?? 1}px`,
          borderTopStyle: item.lineStyle,
          borderTopColor: item.color || "#e2e5e0",
        },
      });
      if (binding.omit) return null;
      return <hr {...binding.props} />;
    }

    case "spacer": {
      const binding = inspectable(componentStyles, item.id, "Spacer", preview, {
        className: cx("jp-cb-spacer", preview && "is-preview"),
        style: { height: `${item.heightPx}px` },
      });
      if (binding.omit) return null;
      return <div {...binding.props} aria-hidden="true" />;
    }
  }
}

/** Renders extra individual components inserted into any existing template section. */
export function SectionExtraItems({
  items,
  componentStyles,
  layerOrder,
  preview = false,
  className,
}: {
  items: readonly CustomBlockItem[] | undefined;
  componentStyles: ComponentStylesMap | undefined;
  layerOrder?: readonly string[];
  preview?: boolean;
  className?: string;
}) {
  if (!items || items.length === 0) return null;
  return (
    <>
      {items.map((item, idx) => {
        const orderIdx = layerOrder?.indexOf(item.id) ?? -1;
        const slotStyle: CSSProperties | undefined =
          layerOrder && layerOrder.length > 0
            ? { order: orderIdx >= 0 ? orderIdx : layerOrder.length + idx }
            : undefined;
        return (
          <div key={item.id} className={cx("jp-extra-slot", className)} style={slotStyle}>
            {renderItem(item, componentStyles, preview)}
          </div>
        );
      })}
    </>
  );
}

/** Composable Figma-style section container rendering individual building-block components. */
export function CustomBlock({
  section,
  preview = false,
}: {
  section: SectionOf<"customBlock">;
  preview?: boolean;
}) {
  const secStyle: CSSProperties = {
    paddingTop: `${section.paddingY ?? 64}px`,
    paddingBottom: `${section.paddingY ?? 64}px`,
    backgroundColor: section.backgroundColor || undefined,
  };
  const innerStyle: CSSProperties = {
    gap: `${section.gap ?? 20}px`,
  };
  const containerClass =
    section.container === "full"
      ? "container-fluid"
      : section.container === "narrow"
        ? "container jp-cb-narrow"
        : "container";

  return (
    <section className="jp-cb-sec" style={secStyle}>
      <div className={containerClass}>
        <div
          className={cx(
            "jp-cb-inner",
            `jp-cb-layout--${section.layout ?? "stack"}`,
            `jp-cb-align--${section.align ?? "left"}`,
          )}
          style={innerStyle}
        >
          {section.items.map((item) => (
            <div key={item.id} className="jp-cb-slot">
              {renderItem(item, section.componentStyles, preview)}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
