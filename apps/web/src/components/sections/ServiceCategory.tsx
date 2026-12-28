"use client";

import { FORM_LIMITS, emailOnlySchema, type SectionOf } from "@jp/schemas";
import Link from "next/link";
import type { CSSProperties } from "react";
import { useId, useState } from "react";
import { usePopups } from "@/components/site/Popups";
import { Lines } from "@/components/ui/Lines";
import { inspectable } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";
import { InspectableImg } from "./InspectableImg";

export type CategoryGradientPresetKey =
  | "software-blue"
  | "platform-green"
  | "augmentation-violet"
  | "enterprise-slate"
  | "advisory-amber"
  | "custom";

export const CATEGORY_GRADIENT_PRESETS: Record<
  Exclude<CategoryGradientPresetKey, "custom">,
  { label: string; start: string; end: string; angle: number }
> = {
  "software-blue": {
    label: "Software Development (Blue)",
    start: "#53b1fd",
    end: "#1570ef",
    angle: 135,
  },
  "platform-green": {
    label: "Platform Implementation (Green)",
    start: "#7eba28",
    end: "#0ca539",
    angle: 135,
  },
  "augmentation-violet": {
    label: "Resource Augmentation (Indigo)",
    start: "#8b5cf6",
    end: "#3b28cc",
    angle: 135,
  },
  "enterprise-slate": {
    label: "Enterprise Charcoal",
    start: "#334155",
    end: "#0f172a",
    angle: 135,
  },
  "advisory-amber": {
    label: "Advisory & Design (Amber)",
    start: "#f59e0b",
    end: "#b45309",
    angle: 135,
  },
};

const HEX_OR_RGB_RE =
  /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/;

function safeGradientColor(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed && HEX_OR_RGB_RE.test(trimmed) ? trimmed : fallback;
}

/** Dark full-width Service Category hero with breadcrumb bar and replaceable photo backdrop. */
export function ServiceCategoryHero({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceCategoryHero">;
  preview?: boolean;
}) {
  const breadcrumb = inspectable(section.componentStyles, "breadcrumb", "Breadcrumb", preview, {
    className: "jp-cat-crumbs",
  });
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview, {
    className: "jp-cat-hero__eyebrow",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-cat-hero__title",
  });
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview, {
    className: "jp-cat-hero__body",
  });

  return (
    <section className="jp-cat-hero">
      <div className="jp-cat-hero__bg">
        <InspectableImg
          image={section.image}
          eager
          alt={section.image.alt || ""}
          componentStyles={section.componentStyles}
          objectId="image"
          label="Hero Image"
          preview={preview}
          className="jp-cat-hero__img"
        />
        <ImageOverlay
          componentStyles={section.componentStyles}
          objectId="image-overlay"
          label="Hero Image Overlay"
          preview={preview}
          className="jp-cat-hero__scrim"
        />
      </div>

      <div className="container jp-cat-hero__inner">
        {!breadcrumb.omit && section.crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" {...breadcrumb.props}>
            <ol>
              <li>
                <Link href="/" aria-label="Home" className="jp-cat-crumbs__home">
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
                    <span className="jp-cat-crumbs__sep" aria-hidden="true">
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

        <div className="jp-cat-hero__copy">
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

/** Service Category Intro + 3-column Sub-Services Grid with add/edit/delete support. */
export function ServiceSubServices({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceSubServices">;
  preview?: boolean;
}) {
  const catName = inspectable(section.componentStyles, "categoryName", "Category Name", preview, {
    className: "jp-cat-sub__catname",
  });
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview, {
    className: "jp-cat-sub__eyebrow",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-cat-sub__heading",
  });
  const text = inspectable(section.componentStyles, "text", "Intro Copy", preview, {
    className: "jp-cat-sub__intro",
  });

  return (
    <section id={section.anchor} className="jp-cat-sub">
      <div className="container">
        <div className="jp-cat-sub__top">
          <div className="jp-cat-sub__left">
            <div className="jp-cat-sub__iconwrap">
              <InspectableImg
                image={section.categoryIcon}
                alt={section.categoryIcon.alt || ""}
                componentStyles={section.componentStyles}
                objectId="categoryIcon"
                label="Category Icon"
                preview={preview}
                className="jp-cat-sub__icon"
              />
            </div>
            {!catName.omit && (
              <div {...catName.props}>
                <Lines text={section.categoryName} />
              </div>
            )}
          </div>

          <div className="jp-cat-sub__right">
            {!eyebrow.omit && <p {...eyebrow.props}>{section.eyebrow}</p>}
            {!heading.omit && (
              <h2 {...heading.props}>
                <Lines text={section.heading} />
              </h2>
            )}
            {!text.omit && (
              <p {...text.props}>
                <Lines text={section.text} />
              </p>
            )}
          </div>
        </div>

        <div className="jp-cat-sub__grid" data-pv-group="items">
          {section.items.length === 0 && preview && (
            <p className="jp-cat-sub__empty">
              No sub-services added yet. Click <strong>+ Add Sub-Service</strong> in the inspector
              or Layers panel.
            </p>
          )}
          {section.items.map((item, i) => {
            const card = inspectable(
              section.componentStyles,
              `subservice-${i}`,
              `Sub-Service ${i + 1}`,
              preview,
              { className: "jp-cat-sub__card" },
            );
            if (card.omit) return null;
            const title = inspectable(
              section.componentStyles,
              `subservice-${i}-title`,
              `Sub-Service ${i + 1} Title`,
              preview,
              { className: "jp-cat-sub__cardtitle" },
            );
            const body = inspectable(
              section.componentStyles,
              `subservice-${i}-text`,
              `Sub-Service ${i + 1} Description`,
              preview,
              { className: "jp-cat-sub__cardtext" },
            );
            const linkLabel = item.linkLabel || "Learn More";
            const inner = (
              <>
                <div className="jp-cat-sub__copy">
                  {!title.omit && (
                    <h3 {...title.props}>
                      <Lines text={item.title} />
                    </h3>
                  )}
                  {!body.omit && <p {...body.props}>{item.text}</p>}
                </div>
                <span className="jp-cat-sub__more">
                  <span>{linkLabel}</span>
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
                    <path
                      d="M3.5 8h9m0 0L8.8 4.3M12.5 8l-3.7 3.7"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </>
            );
            return (
              <article key={i} {...card.props}>
                {item.href ? (
                  <Link href={item.href} className="jp-cat-sub__cardlink">
                    {inner}
                  </Link>
                ) : (
                  <div className="jp-cat-sub__cardlink">{inner}</div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Category-themed gradient "Bridging the Gap" section + stacked Challenge/Solution card. */
export function ServiceCategoryGradient({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceCategoryGradient">;
  preview?: boolean;
}) {
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview, {
    className: "jp-cat-grad__eyebrow",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-cat-grad__heading",
  });
  const chalHead = inspectable(
    section.componentStyles,
    "challengesTitle",
    "Challenges Heading",
    preview,
    { className: "jp-cat-grad__colhead" },
  );
  const solHead = inspectable(
    section.componentStyles,
    "solutionsTitle",
    "Solutions Heading",
    preview,
    { className: "jp-cat-grad__colhead" },
  );

  const themeKey = section.gradientTheme ?? "software-blue";
  const preset =
    themeKey !== "custom"
      ? CATEGORY_GRADIENT_PRESETS[themeKey]
      : CATEGORY_GRADIENT_PRESETS["software-blue"];
  const startColor =
    themeKey === "custom" ? safeGradientColor(section.gradientStart, preset.start) : preset.start;
  const endColor =
    themeKey === "custom" ? safeGradientColor(section.gradientEnd, preset.end) : preset.end;
  const angle =
    typeof section.gradientAngle === "number" && Number.isFinite(section.gradientAngle)
      ? Math.min(360, Math.max(0, section.gradientAngle))
      : preset.angle;

  const sectionVars = {
    "--jp-cat-grad-start": startColor,
    "--jp-cat-grad-end": endColor,
    "--jp-cat-grad-angle": `${angle}deg`,
  } as CSSProperties;

  const checkIcon = section.highlightIcon ?? {
    src: "/images/services/software-development/gradient-check.svg",
    width: 26,
    height: 26,
  };

  return (
    <section id={section.anchor} className="jp-cat-grad" style={sectionVars}>
      <div className="container">
        <div className="jp-cat-grad__grid">
          <div className="jp-cat-grad__left">
            <div className="jp-cat-grad__head">
              {!eyebrow.omit && <p {...eyebrow.props}>{section.eyebrow}</p>}
              {!heading.omit && (
                <h2 {...heading.props}>
                  <Lines text={section.heading} />
                </h2>
              )}
            </div>

            {section.highlights.length > 0 && (
              <ul className="jp-cat-grad__highlights" data-pv-group="highlights">
                {section.highlights.map((item, i) => {
                  const row = inspectable(
                    section.componentStyles,
                    `highlight-${i}`,
                    `Highlight ${i + 1}`,
                    preview,
                  );
                  if (row.omit) return null;
                  return (
                    <li key={i} {...row.props}>
                      <span className="jp-cat-grad__check">
                        <InspectableImg
                          image={checkIcon}
                          alt=""
                          componentStyles={section.componentStyles}
                          objectId="highlightIcon"
                          label="Highlight Icon"
                          preview={preview}
                        />
                      </span>
                      <span>{item}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="jp-cat-grad__card">
            <div className="jp-cat-grad__pane jp-cat-grad__pane--top" data-pv-group="challenges">
              {!chalHead.omit && <h3 {...chalHead.props}>{section.challengesTitle}</h3>}
              <ul className="jp-cat-grad__list">
                {section.challenges.map((c, i) => {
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
                        (c.icon?.src ? (
                          <span className="jp-svc-chal__bullet">
                            <InspectableImg
                              image={c.icon}
                              alt={c.icon.alt || ""}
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
                        {!titleBind.omit && <strong {...titleBind.props}>{c.title}</strong>}
                        {!textBind.omit && <p {...textBind.props}>{c.text}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="jp-cat-grad__pane jp-cat-grad__pane--bot" data-pv-group="solutions">
              {!solHead.omit && <h3 {...solHead.props}>{section.solutionsTitle}</h3>}
              <ul className="jp-cat-grad__list">
                {section.solutions.map((s, i) => {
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
                        (s.icon?.src ? (
                          <span className="jp-svc-chal__bullet">
                            <InspectableImg
                              image={s.icon}
                              alt={s.icon.alt || ""}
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
                        {!titleBind.omit && <strong {...titleBind.props}>{s.title}</strong>}
                        {!textBind.omit && <p {...textBind.props}>{s.text}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Mid-page rounded split CTA card with replaceable left photo and right copy + green button. */
export function ServiceSplitCta({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceSplitCta">;
  preview?: boolean;
}) {
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview, {
    className: "jp-cat-split__eyebrow",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-cat-split__title",
  });
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview, {
    className: "jp-cat-split__body",
  });
  const button = inspectable(section.componentStyles, "button", "CTA Button", preview, {
    className: "jp-cat-split__btn generalFormBtn",
  });

  return (
    <section className="jp-cat-split-sec">
      <div className="container">
        <div className="jp-cat-split">
          <div className="jp-cat-split__media">
            <InspectableImg
              image={section.image}
              alt={section.image.alt || ""}
              componentStyles={section.componentStyles}
              objectId="image"
              label="Feature Photo"
              preview={preview}
              className="jp-cat-split__img"
            />
            <ImageOverlay
              componentStyles={section.componentStyles}
              objectId="image-overlay"
              label="Feature Photo Overlay"
              preview={preview}
            />
          </div>
          <div className="jp-cat-split__content">
            {!eyebrow.omit && <p {...eyebrow.props}>{section.eyebrow}</p>}
            {!heading.omit && (
              <h2 {...heading.props}>
                <Lines text={section.heading} />
              </h2>
            )}
            {!text.omit && (
              <p {...text.props}>
                <Lines text={section.text} />
              </p>
            )}
            {!button.omit && (
              <div className="jp-cat-split__cta">
                <a
                  href="#"
                  {...button.props}
                  data-form-category="project_pitch"
                  data-form-name="Service Page (Cover - Let's build future together)"
                >
                  <span>{section.buttonLabel}</span>
                  <span aria-hidden="true">›</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Side-by-side Execution Models comparison cards with replaceable header photos & CSS scrim overlay. */
export function ServiceExecutionModels({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceExecutionModels">;
  preview?: boolean;
}) {
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview, {
    className: "jp-cat-models__eyebrow",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-cat-models__heading",
  });

  return (
    <section id={section.anchor} className="jp-cat-models-sec">
      <div className="container">
        <div className="jp-cat-models__head">
          {!eyebrow.omit && <p {...eyebrow.props}>{section.eyebrow}</p>}
          {!heading.omit && (
            <h2 {...heading.props}>
              <Lines text={section.heading} />
            </h2>
          )}
        </div>

        <div className="jp-cat-models__grid" data-pv-group="models">
          {section.models.map((model, i) => {
            const card = inspectable(
              section.componentStyles,
              `model-${i}`,
              `Model ${i + 1}`,
              preview,
              { className: "jp-cat-model" },
            );
            if (card.omit) return null;
            const title = inspectable(
              section.componentStyles,
              `model-${i}-title`,
              `Model ${i + 1} Title`,
              preview,
              { className: "jp-cat-model__title" },
            );
            const subtitle = inspectable(
              section.componentStyles,
              `model-${i}-subtitle`,
              `Model ${i + 1} Subtitle`,
              preview,
              { className: "jp-cat-model__subtitle" },
            );
            const intro = inspectable(
              section.componentStyles,
              `model-${i}-intro`,
              `Model ${i + 1} Intro`,
              preview,
              { className: "jp-cat-model__intro" },
            );
            const btn = inspectable(
              section.componentStyles,
              `model-${i}-button`,
              `Model ${i + 1} Button`,
              preview,
              { className: "jp-cat-model__btn generalFormBtn" },
            );

            return (
              <article key={i} {...card.props}>
                <div className="jp-cat-model__hero">
                  <div className="jp-cat-model__media">
                    <InspectableImg
                      image={model.image}
                      alt={model.image.alt || ""}
                      componentStyles={section.componentStyles}
                      objectId={`model-${i}-image`}
                      label={`Model ${i + 1} Header Image`}
                      preview={preview}
                      className="jp-cat-model__img"
                    />
                  </div>
                  <ImageOverlay
                    componentStyles={section.componentStyles}
                    objectId={`model-${i}-overlay`}
                    label={`Model ${i + 1} Overlay`}
                    preview={preview}
                    className="jp-cat-model__scrim"
                  />
                  <div className="jp-cat-model__herocopy">
                    {!title.omit && (
                      <h3 {...title.props}>
                        <Lines text={model.title} />
                      </h3>
                    )}
                    {!subtitle.omit && (
                      <p {...subtitle.props}>
                        <Lines text={model.subtitle} />
                      </p>
                    )}
                  </div>
                </div>

                <div className="jp-cat-model__body">
                  {!intro.omit && (
                    <p {...intro.props}>
                      <Lines text={model.intro} />
                    </p>
                  )}

                  {model.benefits.length > 0 && (
                    <div className="jp-cat-model__block">
                      <span className="jp-cat-model__kicker">{model.benefitsTitle}</span>
                      <ul className="jp-cat-model__benefits">
                        {model.benefits.map((b, bi) => (
                          <li key={bi}>
                            <strong>{b.title}</strong>
                            {b.text ? <span>{b.text}</span> : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {model.bestFor.length > 0 && (
                    <div className="jp-cat-model__bestfor">
                      <span className="jp-cat-model__kicker">{model.bestForTitle}</span>
                      <div className="jp-cat-model__tags">
                        {model.bestFor.map((tag, ti) => (
                          <span key={ti} className="jp-cat-model__tag">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="jp-cat-model__foot">
                  <p className="jp-cat-model__prompt">
                    <Lines text={model.footerPrompt} />
                  </p>
                  {!btn.omit && (
                    <a
                      href="#"
                      {...btn.props}
                      data-form-category="strategy_call"
                      data-form-name="Service Page (Strategy Call)"
                    >
                      <span>{model.buttonLabel}</span>
                      <span aria-hidden="true">›</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Dark full-width Strategy Callout Banner with inline email capture + replaceable right photo. */
export function ServiceStrategyBanner({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceStrategyBanner">;
  preview?: boolean;
}) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const { open } = usePopups();
  const check = (value: string) => {
    const result = emailOnlySchema.safeParse({ email: value });
    const message = result.success ? null : (result.error.issues[0]?.message ?? null);
    setError(message);
    return message === null;
  };
  /** A valid email opens the enquiry form with it filled in. */
  const submit = () => {
    if (!preview && check(email)) {
      const path = typeof window !== "undefined" ? window.location.pathname : "/services";
      open("generalForm", email.trim(), {
        formCategory: "strategy_call",
        formName:
          path === "/clients-and-partners"
            ? "Clients & Partners (Strategy Call)"
            : "Service Page (Strategy Call)",
      });
    }
  };
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview, {
    className: "jp-cat-strat__eyebrow",
  });
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "jp-cat-strat__title",
  });
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview, {
    className: "jp-cat-strat__body",
  });
  const button = inspectable(section.componentStyles, "button", "CTA Button", preview, {
    className: "jp-cat-strat__btn generalFormBtn",
  });

  return (
    <section className="jp-cat-strat">
      <div className="jp-cat-strat__inner">
        <div className="jp-cat-strat__left">
          <div className="jp-cat-strat__copy">
            {!eyebrow.omit && <p {...eyebrow.props}>{section.eyebrow}</p>}
            {!heading.omit && (
              <h2 {...heading.props}>
                <Lines text={section.heading} />
              </h2>
            )}
            {!text.omit && (
              <p {...text.props}>
                <Lines text={section.text} />
              </p>
            )}
          </div>

          <form
            className="jp-cat-strat__form"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <input
              type="email"
              className="jp-cat-strat__input"
              value={email}
              maxLength={FORM_LIMITS.email}
              autoComplete="email"
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) check(e.target.value);
              }}
              onBlur={() => email && check(email)}
              aria-required="true"
              aria-invalid={error !== null}
              aria-describedby={error ? errorId : undefined}
              placeholder={section.emailPlaceholder}
              aria-label={section.emailPlaceholder}
            />
            {!button.omit && (
              <a
                href="#"
                {...button.props}
                role="button"
                data-popup-manual=""
                onClick={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                {section.buttonLabel}
              </a>
            )}
          </form>
          {error && (
            <p id={errorId} className="jp-cat-strat__error" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="jp-cat-strat__right">
          <InspectableImg
            image={section.image}
            alt={section.image.alt || ""}
            componentStyles={section.componentStyles}
            objectId="image"
            label="Strategy Banner Photo"
            preview={preview}
            className="jp-cat-strat__img"
          />
          <ImageOverlay
            componentStyles={section.componentStyles}
            objectId="image-overlay"
            label="Strategy Banner Overlay"
            preview={preview}
          />
        </div>
      </div>
    </section>
  );
}
