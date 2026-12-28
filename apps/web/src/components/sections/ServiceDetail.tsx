"use client";

import type { SectionOf } from "@jp/schemas";
import Link from "next/link";
import type { CSSProperties } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { Lines } from "@/components/ui/Lines";
import { cx } from "@/lib/cx";
import { inspectable } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";
import { InspectableImg } from "./InspectableImg";
import { CATEGORY_GRADIENT_PRESETS } from "./ServiceCategory";

/** Light full-width Individual Service Page hero with breadcrumb overlay and replaceable background image. */
export function ServiceHero({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceHero">;
  preview?: boolean;
}) {
  const breadcrumb = inspectable(section.componentStyles, "breadcrumb", "Breadcrumb", preview, {
    className: "jp-svc-crumbs",
  });
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview, {
    className: "jp-svc-hero__eyebrow",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-svc-hero__title",
  });
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview, {
    className: "jp-svc-hero__body",
  });

  return (
    <section className="jp-svc-hero">
      <div className="jp-svc-hero__bg">
        <InspectableImg
          image={section.image}
          eager
          alt={section.image.alt || ""}
          componentStyles={section.componentStyles}
          objectId="image"
          label="Hero Image"
          preview={preview}
          className="jp-svc-hero__img"
        />
        <ImageOverlay
          componentStyles={section.componentStyles}
          objectId="image-overlay"
          label="Hero Image Overlay"
          preview={preview}
          className="jp-svc-hero__fade"
        />
      </div>

      <div className="container jp-svc-hero__inner">
        {!breadcrumb.omit && section.crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" {...breadcrumb.props}>
            <ol>
              <li>
                <Link href="/" aria-label="Home" className="jp-svc-crumbs__home">
                  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
                    <path
                      d="M3 9.2 10 3.5l7 5.7M5 8v8.2h10V8M8.4 16.2v-4.4h3.2v4.4"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </Link>
              </li>
              {section.crumbs.map((crumb, i) => {
                const isLast = i === section.crumbs.length - 1;
                return (
                  <li key={`${crumb.href}-${i}`} className={isLast ? "is-current" : undefined}>
                    <span className="jp-svc-crumbs__sep" aria-hidden="true">
                      ›
                    </span>
                    {isLast ? (
                      <span aria-current="page">{crumb.label}</span>
                    ) : (
                      <Link href={crumb.href}>{crumb.label}</Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}

        <div className="jp-svc-hero__copy">
          {!eyebrow.omit && <p {...eyebrow.props}>{section.eyebrow}</p>}
          {!heading.omit && (
            <h1 {...heading.props}>
              <Lines text={section.title} />
            </h1>
          )}
          {!text.omit && (
            <p {...text.props}>
              <Lines text={section.text} />
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/** "Why Jami Partners" centered header + 3-column icon pillar grid. */
export function ServiceWhyPillars({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceWhyPillars">;
  preview?: boolean;
}) {
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview, {
    className: "jp-svc-eyebrow jp-svc-eyebrow--center",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-svc-h2 jp-svc-h2--center",
  });

  return (
    <section id={section.anchor} className="jp-svc-sec jp-svc-why">
      <div className="container">
        <div className="jp-svc-why__head">
          {!eyebrow.omit && <p {...eyebrow.props}>{section.eyebrow}</p>}
          {!heading.omit && (
            <h2 {...heading.props}>
              <Lines text={section.heading} />
            </h2>
          )}
        </div>

        <div className="jp-svc-why__grid" data-pv-group="pillars">
          {section.pillars.map((pillar, i) => {
            const card = inspectable(
              section.componentStyles,
              `pillar-${i}`,
              `Pillar ${i + 1}`,
              preview,
              { className: "jp-svc-why__card" },
            );
            if (card.omit) return null;
            const title = inspectable(
              section.componentStyles,
              `pillar-${i}-title`,
              `Pillar ${i + 1} Title`,
              preview,
              { className: "jp-svc-why__title" },
            );
            const body = inspectable(
              section.componentStyles,
              `pillar-${i}-text`,
              `Pillar ${i + 1} Text`,
              preview,
              { className: "jp-svc-why__text" },
            );
            return (
              <div key={i} {...card.props}>
                <div className="jp-svc-why__iconwrap">
                  <InspectableImg
                    image={pillar.icon}
                    alt={pillar.icon.alt || ""}
                    componentStyles={section.componentStyles}
                    objectId={`pillar-${i}-icon`}
                    label={`Pillar ${i + 1} Icon`}
                    preview={preview}
                    className="jp-svc-why__icon"
                  />
                </div>
                {!title.omit && <h3 {...title.props}>{pillar.title}</h3>}
                {!body.omit && <p {...body.props}>{pillar.text}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Mid-page dark charcoal CTA banner with left replaceable image thumbnail and button. */
export function ServiceCtaBanner({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceCtaBanner">;
  preview?: boolean;
}) {
  const heading = inspectable(section.componentStyles, "heading", "CTA Heading", preview, {
    className: "jp-svc-ctaban__title",
  });
  const button = inspectable(section.componentStyles, "button", "CTA Button", preview, {
    className: "jp-svc-ctaban__btn generalFormBtn",
  });

  return (
    <section className="jp-svc-ctaban-sec">
      <div className="container">
        <div className="jp-svc-ctaban">
          <div className="jp-svc-ctaban__media">
            <InspectableImg
              image={section.image}
              alt={section.image.alt || ""}
              componentStyles={section.componentStyles}
              objectId="image"
              label="Banner Image"
              preview={preview}
              className="jp-svc-ctaban__img"
            />
            <ImageOverlay
              componentStyles={section.componentStyles}
              objectId="image-overlay"
              label="Banner Image Overlay"
              preview={preview}
            />
          </div>
          <div className="jp-svc-ctaban__content">
            {!heading.omit && (
              <h3 {...heading.props}>
                <Lines text={section.heading} />
              </h3>
            )}
            {!button.omit && (
              <a
                href="#"
                {...button.props}
                data-form-category="project_pitch"
                data-form-name="Service Page (Cover - Let's build future together)"
              >
                {section.buttonLabel}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Challenges We Solve" split heading + 2-column Challenge/Solution comparison + 4-column Benefits strip. */
export function ServiceChallenges({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceChallenges">;
  preview?: boolean;
}) {
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview, {
    className: "jp-svc-eyebrow jp-svc-eyebrow--upper",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-svc-h2",
  });
  const chalHead = inspectable(
    section.componentStyles,
    "challengesTitle",
    "Challenges Column Heading",
    preview,
    { className: "jp-svc-chal__colhead" },
  );
  const solHead = inspectable(
    section.componentStyles,
    "solutionsTitle",
    "Solutions Column Heading",
    preview,
    { className: "jp-svc-chal__colhead" },
  );

  const benefitIcon = section.benefitIcon ?? {
    src: "/images/services/product-platform/benefit-check.svg",
    width: 24,
    height: 27,
  };

  return (
    <section id={section.anchor} className="jp-svc-sec jp-svc-chal">
      <div className="container">
        <div className="jp-svc-chal__top">
          <div className="jp-svc-chal__left">
            {!eyebrow.omit && <p {...eyebrow.props}>{section.eyebrow}</p>}
            {!heading.omit && (
              <h2 {...heading.props}>
                <Lines text={section.heading} />
              </h2>
            )}
          </div>

          <div className="jp-svc-chal__cards">
            <div className="jp-svc-chal__card jp-svc-chal__card--light" data-pv-group="challenges">
              {!chalHead.omit && <h3 {...chalHead.props}>{section.challengesTitle}</h3>}
              <ul className="jp-svc-chal__list">
                {section.challenges.map((item, i) => {
                  const row = inspectable(
                    section.componentStyles,
                    `challenge-${i}`,
                    `Challenge ${i + 1}`,
                    preview,
                    { className: "jp-svc-chal__item" },
                  );
                  if (row.omit) return null;
                  const bullet = inspectable(
                    section.componentStyles,
                    `challenge-${i}-icon`,
                    `Challenge ${i + 1} Bullet Icon`,
                    preview,
                    { className: "jp-svc-chal__bullet" },
                  );
                  const titleBind = inspectable(
                    section.componentStyles,
                    `challenge-${i}-title`,
                    `Challenge ${i + 1} Title`,
                    preview,
                  );
                  const textBind = inspectable(
                    section.componentStyles,
                    `challenge-${i}-text`,
                    `Challenge ${i + 1} Description`,
                    preview,
                  );
                  return (
                    <li key={i} {...row.props}>
                      {!bullet.omit &&
                        (item.icon?.src ? (
                          <span className="jp-svc-chal__bullet">
                            <InspectableImg
                              image={item.icon}
                              alt={item.icon.alt || ""}
                              componentStyles={section.componentStyles}
                              objectId={`challenge-${i}-icon`}
                              label={`Challenge ${i + 1} Bullet Icon`}
                              preview={preview}
                              className="jp-svc-chal__bulletimg"
                            />
                          </span>
                        ) : (
                          <span {...bullet.props} aria-hidden="true">
                            <span className="jp-svc-chal__dot" />
                          </span>
                        ))}
                      <div className="jp-svc-chal__copy">
                        {!titleBind.omit && <strong {...titleBind.props}>{item.title}</strong>}
                        {!textBind.omit && <p {...textBind.props}>{item.text}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="jp-svc-chal__card jp-svc-chal__card--tint" data-pv-group="solutions">
              {!solHead.omit && <h3 {...solHead.props}>{section.solutionsTitle}</h3>}
              <ul className="jp-svc-chal__list">
                {section.solutions.map((item, i) => {
                  const row = inspectable(
                    section.componentStyles,
                    `solution-${i}`,
                    `Solution ${i + 1}`,
                    preview,
                    { className: "jp-svc-chal__item" },
                  );
                  if (row.omit) return null;
                  const bullet = inspectable(
                    section.componentStyles,
                    `solution-${i}-icon`,
                    `Solution ${i + 1} Bullet Icon`,
                    preview,
                    { className: "jp-svc-chal__bullet" },
                  );
                  const titleBind = inspectable(
                    section.componentStyles,
                    `solution-${i}-title`,
                    `Solution ${i + 1} Title`,
                    preview,
                  );
                  const textBind = inspectable(
                    section.componentStyles,
                    `solution-${i}-text`,
                    `Solution ${i + 1} Description`,
                    preview,
                  );
                  return (
                    <li key={i} {...row.props}>
                      {!bullet.omit &&
                        (item.icon?.src ? (
                          <span className="jp-svc-chal__bullet">
                            <InspectableImg
                              image={item.icon}
                              alt={item.icon.alt || ""}
                              componentStyles={section.componentStyles}
                              objectId={`solution-${i}-icon`}
                              label={`Solution ${i + 1} Bullet Icon`}
                              preview={preview}
                              className="jp-svc-chal__bulletimg"
                            />
                          </span>
                        ) : (
                          <span {...bullet.props} aria-hidden="true">
                            <span className="jp-svc-chal__dot" />
                          </span>
                        ))}
                      <div className="jp-svc-chal__copy">
                        {!titleBind.omit && <strong {...titleBind.props}>{item.title}</strong>}
                        {!textBind.omit && <p {...textBind.props}>{item.text}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {section.benefits.length > 0 && (
          <>
            <hr className="jp-svc-divider" />
            <div className="jp-svc-benefits" data-pv-group="benefits">
              {section.benefits.map((b, i) => {
                const item = inspectable(
                  section.componentStyles,
                  `benefit-${i}`,
                  `Benefit ${i + 1}`,
                  preview,
                  { className: "jp-svc-benefit" },
                );
                if (item.omit) return null;
                return (
                  <div key={i} {...item.props}>
                    <div className="jp-svc-benefit__icon">
                      <InspectableImg
                        image={benefitIcon}
                        alt=""
                        componentStyles={section.componentStyles}
                        objectId="benefitIcon"
                        label="Benefit Icon"
                        preview={preview}
                      />
                    </div>
                    <div className="jp-svc-benefit__copy">
                      <h4>{b.title}</h4>
                      <p>{b.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** Vibrant blue gradient "Core Capabilities" grid with add/edit/delete capability items. */
export function ServiceCapabilities({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceCapabilities">;
  preview?: boolean;
}) {
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview, {
    className: "jp-svc-cap__eyebrow",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-svc-cap__title",
  });
  const tagline = inspectable(section.componentStyles, "tagline", "Right Tagline", preview, {
    className: "jp-svc-cap__tagline",
  });
  const caption = inspectable(section.componentStyles, "caption", "Right Caption", preview, {
    className: "jp-svc-cap__caption",
  });

  const themeKey = section.gradientTheme ?? "software-blue";
  const preset =
    themeKey !== "custom"
      ? CATEGORY_GRADIENT_PRESETS[themeKey]
      : CATEGORY_GRADIENT_PRESETS["software-blue"];
  const hexOrRgb =
    /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/;
  const startColor =
    themeKey === "custom" && section.gradientStart && hexOrRgb.test(section.gradientStart.trim())
      ? section.gradientStart.trim()
      : preset.start;
  const endColor =
    themeKey === "custom" && section.gradientEnd && hexOrRgb.test(section.gradientEnd.trim())
      ? section.gradientEnd.trim()
      : preset.end;
  const angle =
    typeof section.gradientAngle === "number" && Number.isFinite(section.gradientAngle)
      ? Math.min(360, Math.max(0, section.gradientAngle))
      : preset.angle;
  const gradStyle =
    section.gradientTheme || section.gradientStart || section.gradientEnd || section.gradientAngle
      ? ({
          "--jp-svc-cap-start": startColor,
          "--jp-svc-cap-end": endColor,
          "--jp-svc-cap-angle": `${angle}deg`,
        } as CSSProperties)
      : undefined;

  return (
    <section id={section.anchor} className="jp-svc-cap-wrap">
      <div className={cx("jp-svc-cap", gradStyle && "jp-svc-cap--themed")} style={gradStyle}>
        <div className="container">
          <div className="jp-svc-cap__top">
            <div className="jp-svc-cap__left">
              {!eyebrow.omit && <p {...eyebrow.props}>{section.eyebrow}</p>}
              {!heading.omit && (
                <h2 {...heading.props}>
                  <Lines text={section.heading} />
                </h2>
              )}
            </div>
            <div className="jp-svc-cap__right">
              {!tagline.omit && (
                <div {...tagline.props}>
                  <Lines text={section.tagline} />
                </div>
              )}
              {!caption.omit && (
                <p {...caption.props}>
                  <Lines text={section.caption} />
                </p>
              )}
            </div>
          </div>

          <hr className="jp-svc-cap__divider" />

          <div className="jp-svc-cap__grid" data-pv-group="items">
            {section.items.length === 0 && preview && (
              <p className="jp-svc-cap__empty">
                No capabilities added yet. Click <strong>+ Add</strong> in Core Capabilities to add
                items for this service.
              </p>
            )}
            {section.items.map((item, i) => {
              const card = inspectable(
                section.componentStyles,
                `capability-${i}`,
                `Capability ${i + 1}`,
                preview,
                { className: "jp-svc-cap__item" },
              );
              if (card.omit) return null;
              const title = inspectable(
                section.componentStyles,
                `capability-${i}-title`,
                `Capability ${i + 1} Title`,
                preview,
                { className: "jp-svc-cap__item-title" },
              );
              const body = inspectable(
                section.componentStyles,
                `capability-${i}-text`,
                `Capability ${i + 1} Text`,
                preview,
                { className: "jp-svc-cap__item-text" },
              );
              return (
                <article key={i} {...card.props}>
                  {!title.omit && <h3 {...title.props}>{item.title}</h3>}
                  {!body.omit && <p {...body.props}>{item.text}</p>}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Engineering Best Practices" light grey section with left heading + replaceable image and 2-col checklist. */
export function ServiceBestPractices({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceBestPractices">;
  preview?: boolean;
}) {
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview, {
    className: "jp-svc-eyebrow",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-svc-h2",
  });
  const checkIcon = section.itemIcon ?? {
    src: "/images/services/product-platform/practice-check.svg",
    width: 24,
    height: 30,
  };

  return (
    <section id={section.anchor} className="jp-svc-sec jp-svc-bp">
      <div className="container">
        <div className="jp-svc-bp__layout">
          <div className="jp-svc-bp__left">
            {!eyebrow.omit && <p {...eyebrow.props}>{section.eyebrow}</p>}
            {!heading.omit && (
              <h2 {...heading.props}>
                <Lines text={section.heading} />
              </h2>
            )}
            <div className="jp-svc-bp__media">
              <InspectableImg
                image={section.image}
                alt={section.image.alt || ""}
                componentStyles={section.componentStyles}
                objectId="image"
                label="Best Practices Image"
                preview={preview}
                className="jp-svc-bp__img"
              />
            </div>
          </div>

          <div className="jp-svc-bp__grid" data-pv-group="items">
            {section.items.map((item, i) => {
              const card = inspectable(
                section.componentStyles,
                `practice-${i}`,
                `Practice ${i + 1}`,
                preview,
                { className: "jp-svc-bp__item" },
              );
              if (card.omit) return null;
              return (
                <div key={i} {...card.props}>
                  <div className="jp-svc-bp__icon">
                    <InspectableImg
                      image={checkIcon}
                      alt=""
                      componentStyles={section.componentStyles}
                      objectId="itemIcon"
                      label="Practice Icon"
                      preview={preview}
                    />
                  </div>
                  <div className="jp-svc-bp__copy">
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Our Approach" 3-step vertical timeline card with elevated icons, CTA button, and replaceable right photo. */
export function ServiceProcess({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceProcess">;
  preview?: boolean;
}) {
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview, {
    className: "jp-svc-eyebrow",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-svc-proc__title",
  });
  const button = inspectable(section.componentStyles, "button", "CTA Button", preview, {
    className: "jp-svc-proc__btn generalFormBtn",
  });

  return (
    <section id={section.anchor} className="jp-svc-sec jp-svc-proc-sec">
      <div className="container">
        <div className="jp-svc-proc">
          <div className="jp-svc-proc__left">
            <div className="jp-svc-proc__head">
              {!eyebrow.omit && <p {...eyebrow.props}>{section.eyebrow}</p>}
              {!heading.omit && (
                <h2 {...heading.props}>
                  <Lines text={section.heading} />
                </h2>
              )}
            </div>

            <div
              className={cx(
                "jp-svc-proc__timeline",
                !button.omit && "jp-svc-proc__timeline--has-cta",
              )}
            >
              <ol className="jp-svc-proc__steps" data-pv-group="steps">
                {section.steps.map((step, i) => {
                  const row = inspectable(
                    section.componentStyles,
                    `step-${i}`,
                    `Step ${i + 1}`,
                    preview,
                    { className: "jp-svc-proc__step" },
                  );
                  if (row.omit) return null;
                  return (
                    <li key={i} {...row.props}>
                      <div className="jp-svc-proc__stepicon">
                        <InspectableImg
                          image={step.icon}
                          alt={step.icon.alt || ""}
                          componentStyles={section.componentStyles}
                          objectId={`step-${i}-icon`}
                          label={`Step ${i + 1} Icon`}
                          preview={preview}
                        />
                      </div>
                      <div className="jp-svc-proc__stepcopy">
                        <h3>{step.title}</h3>
                        <p>{step.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {!button.omit && (
                <div className="jp-svc-proc__cta">
                  <a
                    href="#"
                    {...button.props}
                    data-form-category="general_enquiry"
                    data-form-name="Service Page (Main CTA)"
                  >
                    {section.buttonLabel}
                  </a>
                </div>
              )}
            </div>
          </div>

          <div className="jp-svc-proc__right">
            <InspectableImg
              image={section.image}
              alt={section.image.alt || ""}
              componentStyles={section.componentStyles}
              objectId="image"
              label="Process Image"
              preview={preview}
              className="jp-svc-proc__img"
            />
            <ImageOverlay
              componentStyles={section.componentStyles}
              objectId="image-overlay"
              label="Process Image Overlay"
              preview={preview}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Single-question interactive accordion FAQ list matching the Figma FAQs design. */
export function ServiceFaqs({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceFaqs">;
  preview?: boolean;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const listRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-svc-h2 jp-svc-h2--center",
  });

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const onOpen = (e: Event) => {
      const idx = (e as CustomEvent<number>).detail;
      if (typeof idx === "number" && idx >= 0) setOpenIndex(idx);
    };
    el.addEventListener("jp-pv-open-faq", onOpen);
    return () => el.removeEventListener("jp-pv-open-faq", onOpen);
  }, []);

  const activeIndex = openIndex !== null && openIndex < section.items.length ? openIndex : null;

  return (
    <section id={section.anchor} className="jp-svc-sec jp-svc-faqs">
      <div className="container">
        {!heading.omit && <h2 {...heading.props}>{section.heading}</h2>}

        <div ref={listRef} className="jp-svc-faqs__list" data-pv-group="items">
          {section.items.length === 0 && preview && (
            <p className="jp-svc-faqs__empty">
              No FAQs added yet. Click <strong>+ Add FAQ</strong> in the inspector or Layers panel
              to add a question &amp; answer.
            </p>
          )}
          {section.items.map((item, i) => {
            const isOpen = activeIndex === i;
            const headId = `${baseId}-faq-head-${i}`;
            const panelId = `${baseId}-faq-panel-${i}`;
            const card = inspectable(section.componentStyles, `faq-${i}`, `FAQ ${i + 1}`, preview, {
              className: cx("jp-svc-faq", isOpen && "is-open"),
            });
            if (card.omit) return null;
            const qBind = inspectable(
              section.componentStyles,
              `faq-${i}-question`,
              `FAQ ${i + 1} Question`,
              preview,
              { className: "jp-svc-faq__q" },
            );
            const aBind = inspectable(
              section.componentStyles,
              `faq-${i}-answer`,
              `FAQ ${i + 1} Answer`,
              preview,
              { className: "jp-svc-faq__a" },
            );
            return (
              <div key={i} {...card.props}>
                <button
                  id={headId}
                  type="button"
                  className="jp-svc-faq__head jp-cb-acc-head"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex((cur) => (cur === i ? null : i))}
                >
                  {!qBind.omit && <span {...qBind.props}>{item.question}</span>}
                  <span className="jp-svc-faq__chev" aria-hidden="true">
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
                {isOpen && !aBind.omit && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={headId}
                    className="jp-svc-faq__body"
                  >
                    <p {...aBind.props}>
                      <Lines text={item.answer} />
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
