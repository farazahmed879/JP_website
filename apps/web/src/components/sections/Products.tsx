import type { ComponentStylesMap, ImageAsset, SectionOf } from "@jp/schemas";
import { Icon } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { isLucideSrc, LucideIconView } from "@/components/ui/LucideIcon";
import { Lines } from "@/components/ui/Lines";
import { Rich } from "@/components/ui/Rich";
import { backgroundStyle } from "@/lib/background";
import { cx } from "@/lib/cx";
import { spaced } from "@/lib/spaced";
import { inspectable, layerOrderStyle } from "./componentStyle";
import { SectionExtraItems } from "./CustomBlock";
import { ImageOverlay } from "./ImageOverlay";
import { InspectableImg } from "./InspectableImg";

/** Product page sections (Biometric Suite, Pool Management System, IDC Adaptor). */

type IconItem = { icon: ImageAsset; label: string };

/** `<li><img> <span>label</span></li>` lists used by several product blocks. */
function IconList({ items }: { items: IconItem[] }) {
  return (
    <ul>
      {spaced(
        items.map((item, i) => (
          <li key={i}>
            <Img image={item.icon} alt="" />{" "}
            <span>
              <Lines text={item.label} />
            </span>
          </li>
        )),
      )}
    </ul>
  );
}

function Heading({
  eyebrow,
  children,
  componentStyles,
  preview,
  headingId = "heading",
  headingLabel = "Heading",
  eyebrowId = "eyebrow",
  eyebrowLabel = "Eyebrow",
}: {
  eyebrow: string;
  children?: React.ReactNode;
  componentStyles: ComponentStylesMap | undefined;
  preview: boolean;
  headingId?: string;
  headingLabel?: string;
  eyebrowId?: string;
  eyebrowLabel?: string;
}) {
  const h = inspectable(componentStyles, headingId, headingLabel, preview);
  const e = inspectable(componentStyles, eyebrowId, eyebrowLabel, preview);
  if (!children) {
    if (e.omit) return null;
    return (
      <h2>
        <span {...e.props}>{eyebrow}</span>
      </h2>
    );
  }
  if (e.omit && h.omit) return null;
  return (
    <h2>
      {!e.omit && <span {...e.props}>{eyebrow}</span>}
      {!h.omit && (
        <>
          {" "}
          <data value="" {...h.props} className={cx("jp-h-text", h.props.className)}>
            {children}
          </data>
        </>
      )}
    </h2>
  );
}

export function ProductIntro({
  section,
  preview = false,
}: {
  section: SectionOf<"productIntro">;
  preview?: boolean;
}) {
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview);
  const note = inspectable(section.componentStyles, "note", "Note", preview, { className: "mb-0" });
  return (
    <section
      id={section.anchor}
      className={cx("touchSecurSec", section.variant)}
      style={backgroundStyle(section.background)}
    >
      <div className="container">
        <div className="row align-items-center">
          <div className={section.column}>
            <div className="touchSecArea jp-flex-col">
              <div style={layerOrderStyle(section.layerOrder, "heading", 0)}>
                <Heading
                  eyebrow={section.eyebrow}
                  componentStyles={section.componentStyles}
                  preview={preview}
                >
                  {section.heading}
                </Heading>
              </div>
              {!text.omit && (
                <p
                  {...text.props}
                  style={{ ...text.props.style, ...layerOrderStyle(section.layerOrder, "text", 1) }}
                >
                  {section.text}
                </p>
              )}
              <SectionExtraItems
                items={section.extraItems}
                componentStyles={section.componentStyles}
                layerOrder={section.layerOrder}
                preview={preview}
              />
            </div>
          </div>
          {section.image && (
            <div className="col-sm-6">
              <InspectableImg
                image={section.image}
                alt=""
                componentStyles={section.componentStyles}
                objectId="image"
                label="Product Image"
                preview={preview}
                overlay={{ objectId: "image-overlay", label: "Product Image Overlay" }}
              />
            </div>
          )}
        </div>
        {section.features && (
          <div className="row">
            {section.features.map((feature, i) => {
              const card = inspectable(
                section.componentStyles,
                `feature-${i}`,
                `Feature ${i + 1}`,
                preview,
                { className: "touchSecureList" },
              );
              if (card.omit) return null;
              const featTitle = inspectable(
                section.componentStyles,
                `feature-${i}-title`,
                `Feature ${i + 1} Title`,
                preview,
              );
              const featPoints = inspectable(
                section.componentStyles,
                `feature-${i}-points`,
                `Feature ${i + 1} Points`,
                preview,
              );
              return (
                <div key={feature.title + i} className="col-sm-4">
                  <div {...card.props}>
                    {!featTitle.omit && (
                      <h3 {...featTitle.props}>
                        <Img image={feature.icon} alt="" /> {feature.title}
                      </h3>
                    )}
                    {!featPoints.omit && (
                      <ul {...featPoints.props}>
                        {spaced(
                          feature.points.map((p) => (
                            <li key={p}>
                              <Icon name="check" /> {p}
                            </li>
                          )),
                        )}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })}
            {section.note && !note.omit && (
              <div className="col-sm-12">
                <p {...note.props}>
                  <Rich text={section.note} />
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export function LogoRow({
  section,
  preview = false,
}: {
  section: SectionOf<"logoRow">;
  preview?: boolean;
}) {
  const title = inspectable(section.componentStyles, "title", "Row Title", preview);
  return (
    <section className="trustedArea">
      <div className="container">
        <div className="row align-items-center">
          <div className="col-sm-12">
            <ul>
              {!title.omit && (
                <li>
                  <h3 {...title.props}>{section.title}</h3>
                </li>
              )}
              {spaced(
                section.logos.flatMap((logo, i) => {
                  const item = inspectable(
                    section.componentStyles,
                    `logo-${i}`,
                    `Logo ${i + 1}`,
                    preview,
                  );
                  if (item.omit) return [];
                  return [
                    <li key={i} {...item.props}>
                      <Img image={logo} alt="" />
                    </li>,
                  ];
                }),
              )}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ModuleCards({
  section,
  preview = false,
}: {
  section: SectionOf<"moduleCards">;
  preview?: boolean;
}) {
  return (
    <section id={section.anchor} className="greenSec" style={backgroundStyle(section.background)}>
      <div className="container">
        <div className="row">
          <div className="col-sm-12">
            <Heading
              eyebrow={section.eyebrow}
              componentStyles={section.componentStyles}
              preview={preview}
            >
              {section.heading}
            </Heading>
          </div>
          {section.cards.map((card, i) => {
            const box = inspectable(
              section.componentStyles,
              `card-${i}`,
              `Module ${i + 1} Card`,
              preview,
              { className: "grayBox" },
            );
            if (box.omit) return null;
            const cardTitle = inspectable(
              section.componentStyles,
              `card-${i}-title`,
              `Module ${i + 1} Title`,
              preview,
            );
            const cardText = inspectable(
              section.componentStyles,
              `card-${i}-text`,
              `Module ${i + 1} Copy`,
              preview,
            );
            return (
              <div key={i} className="col-sm-4">
                <div {...box.props}>
                  <ImageOverlay
                    componentStyles={section.componentStyles}
                    objectId={`card-${i}-overlay`}
                    label={`Challenge ${i + 1} Overlay`}
                    preview={preview}
                  />
                  {!cardTitle.omit && (
                    <h4 {...cardTitle.props}>
                      <Lines text={card.title} />
                    </h4>
                  )}
                  {!cardText.omit && <p {...cardText.props}>{card.text}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function ChallengeCards({
  section,
  preview = false,
}: {
  section: SectionOf<"challengeCards">;
  preview?: boolean;
}) {
  return (
    <section id={section.anchor} className="challangeSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-12">
            <Heading
              eyebrow={section.eyebrow}
              componentStyles={section.componentStyles}
              preview={preview}
            />
          </div>
          {section.cards.map((card, i) => {
            const box = inspectable(
              section.componentStyles,
              `card-${i}`,
              `Challenge ${i + 1} Card`,
              preview,
              { className: "chalangeGrayBox", style: backgroundStyle(card.background) },
            );
            if (box.omit) return null;
            const cardTitle = inspectable(
              section.componentStyles,
              `card-${i}-title`,
              `Challenge ${i + 1} Title`,
              preview,
            );
            const cardText = inspectable(
              section.componentStyles,
              `card-${i}-text`,
              `Challenge ${i + 1} Copy`,
              preview,
            );
            return (
              <div key={card.title + i} className="col-sm-6">
                <div {...box.props}>
                  <ImageOverlay
                    componentStyles={section.componentStyles}
                    objectId={`card-${i}-overlay`}
                    label={`Challenge ${i + 1} Overlay`}
                    preview={preview}
                  />
                  {!cardTitle.omit && (
                    <h4 {...cardTitle.props}>
                      <Img image={card.icon} alt="" /> {card.title}
                    </h4>
                  )}
                  {!cardText.omit && (
                    <p {...cardText.props}>
                      <Rich text={card.text} />
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FingerprintFeatures({
  section,
  preview = false,
}: {
  section: SectionOf<"fingerprintFeatures">;
  preview?: boolean;
}) {
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview);
  return (
    <section id={section.anchor} className="biomatSec" style={backgroundStyle(section.background)}>
      <div className="container">
        <div className="row">
          <div className="col-sm-4 d-flex align-items-end">
            <InspectableImg
              image={section.image}
              alt=""
              componentStyles={section.componentStyles}
              objectId="image"
              label="Feature Image"
              preview={preview}
              overlay={{ objectId: "image-overlay", label: "Feature Image Overlay" }}
            />
          </div>
          <div className="col-sm-8 d-flex align-items-center pl-5">
            <div className="bioCnt">
              <Heading
                eyebrow={section.eyebrow}
                componentStyles={section.componentStyles}
                preview={preview}
              >
                {section.heading}
              </Heading>
              {!text.omit && (
                <p {...text.props}>
                  <Lines text={section.text} />
                </p>
              )}
              {section.groups.map((group, i) => (
                <FeatureGroup
                  key={i}
                  group={group}
                  componentStyles={section.componentStyles}
                  prefix={`group-${i}`}
                  labelPrefix={`Group ${i + 1}`}
                  preview={preview}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureGroup({
  group,
  componentStyles,
  prefix,
  labelPrefix,
  preview,
}: {
  group: { title?: string; items: IconItem[] };
  componentStyles: ComponentStylesMap | undefined;
  prefix: string;
  labelPrefix: string;
  preview: boolean;
}) {
  const titleBinding = group.title
    ? inspectable(componentStyles, `${prefix}-title`, `${labelPrefix} Title`, preview)
    : null;
  const itemsBinding = inspectable(
    componentStyles,
    `${prefix}-items`,
    `${labelPrefix} List`,
    preview,
  );
  return (
    <>
      {group.title && titleBinding && !titleBinding.omit && (
        <h6 {...titleBinding.props}>{group.title}</h6>
      )}
      {!itemsBinding.omit && (
        <div {...itemsBinding.props}>
          <IconList items={group.items} />
        </div>
      )}
    </>
  );
}

export function FaceFeatures({
  section,
  preview = false,
}: {
  section: SectionOf<"faceFeatures">;
  preview?: boolean;
}) {
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview);
  const listTitle = inspectable(section.componentStyles, "listTitle", "List Title", preview);
  const itemsBinding = inspectable(section.componentStyles, "items", "Feature List", preview);
  return (
    <section id={section.anchor} className="faceSec" style={backgroundStyle(section.background)}>
      <div className="container">
        <div className="row">
          <div className="col-sm-12 text-center mb-5 pb-3">
            <InspectableImg
              image={section.image}
              alt=""
              size={{ width: 500 }}
              componentStyles={section.componentStyles}
              objectId="image"
              label="Feature Image"
              preview={preview}
              overlay={{ objectId: "image-overlay", label: "Feature Image Overlay" }}
            />
          </div>
          <div className="col-sm-7">
            <div className="faceContent">
              <Heading
                eyebrow={section.eyebrow}
                componentStyles={section.componentStyles}
                preview={preview}
              >
                {section.heading}
              </Heading>
              {!text.omit && <p {...text.props}>{section.text}</p>}
            </div>
          </div>
          <div className="col-sm-5">
            <div className="faeList">
              {!listTitle.omit && <h6 {...listTitle.props}>{section.listTitle}</h6>}
              {!itemsBinding.omit && (
                <div {...itemsBinding.props}>
                  <IconList items={section.items} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ImageBlock({
  section,
  preview = false,
}: {
  section: SectionOf<"imageBlock">;
  preview?: boolean;
}) {
  return (
    <section id={section.anchor} className={section.className}>
      <div className="container">
        <div className="row">
          <div className="col-sm-12 text-center">
            <Heading
              eyebrow={section.eyebrow}
              componentStyles={section.componentStyles}
              preview={preview}
            />
            <InspectableImg
              image={section.image}
              alt=""
              size={section.size ?? false}
              componentStyles={section.componentStyles}
              objectId="image"
              label="Image"
              preview={preview}
              overlay={{ objectId: "image-overlay", label: "Image Overlay" }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function OcrFeatures({
  section,
  preview = false,
}: {
  section: SectionOf<"ocrFeatures">;
  preview?: boolean;
}) {
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview);
  return (
    <section className="secOCRsec" style={backgroundStyle(section.background)}>
      <div className="container">
        <div className="row">
          <div className="col-sm-5">
            <div className="mobileCnt">
              <Heading
                eyebrow={section.eyebrow}
                componentStyles={section.componentStyles}
                preview={preview}
              >
                {section.heading}
              </Heading>
              {!text.omit && <p {...text.props}>{section.text}</p>}
            </div>
          </div>
          <div className="col-sm-6 offset-1">
            <InspectableImg
              image={section.image}
              alt=""
              componentStyles={section.componentStyles}
              objectId="image"
              label="Feature Image"
              preview={preview}
              overlay={{ objectId: "image-overlay", label: "Feature Image Overlay" }}
            />
          </div>
          <div className="col-sm-5">
            <FeatureGroup
              group={section.features}
              componentStyles={section.componentStyles}
              prefix="features"
              labelPrefix="Features"
              preview={preview}
            />
          </div>
          <div className="col-sm-6">
            <FeatureGroup
              group={section.technical}
              componentStyles={section.componentStyles}
              prefix="technical"
              labelPrefix="Technical"
              preview={preview}
            />
          </div>
        </div>
        <div className="row">
          <div className="col-sm-12">
            <div className="dataFlowArea">
              <Heading
                eyebrow={section.flowTitle}
                componentStyles={section.componentStyles}
                preview={preview}
                eyebrowId="flowTitle"
                eyebrowLabel="Flow Title"
              />
              <InspectableImg
                image={section.flowImage}
                alt=""
                componentStyles={section.componentStyles}
                objectId="flowImage"
                label="Flow Diagram"
                preview={preview}
                overlay={{ objectId: "flowImage-overlay", label: "Flow Diagram Overlay" }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductStats({
  section,
  preview = false,
}: {
  section: SectionOf<"productStats">;
  preview?: boolean;
}) {
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview);
  const renderedStats = section.stats.flatMap((stat, i) => {
    const item = inspectable(section.componentStyles, `stat-${i}`, `Stat ${i + 1}`, preview);
    if (item.omit) return [];
    const statValue = inspectable(
      section.componentStyles,
      `stat-${i}-value`,
      `Stat ${i + 1} Value`,
      preview,
    );
    const statLabel = inspectable(
      section.componentStyles,
      `stat-${i}-label`,
      `Stat ${i + 1} Label`,
      preview,
    );
    return [
      <li key={stat.value + stat.label + i} {...item.props}>
        {!statValue.omit && <h6 {...statValue.props}>{stat.value}</h6>}
        {!statLabel.omit && (
          <p {...statLabel.props}>
            <Lines text={stat.label} />
          </p>
        )}
      </li>,
    ];
  });
  return (
    <section className="csSec">
      <div className="container">
        <div className="row">
          <div
            className="col-sm-6 jp-flex-col"
            style={layerOrderStyle(section.layerOrder, "heading", 0)}
          >
            <div style={layerOrderStyle(section.layerOrder, "heading", 0)}>
              <Heading
                eyebrow={section.eyebrow}
                componentStyles={section.componentStyles}
                preview={preview}
              >
                <Lines text={section.heading} />
              </Heading>
            </div>
            {!text.omit && (
              <p
                {...text.props}
                style={{ ...text.props.style, ...layerOrderStyle(section.layerOrder, "text", 1) }}
              >
                {section.text}
              </p>
            )}
            <SectionExtraItems
              items={section.extraItems}
              componentStyles={section.componentStyles}
              layerOrder={section.layerOrder}
              preview={preview}
            />
          </div>
          <div
            className="col-sm-6 text-center"
            style={layerOrderStyle(section.layerOrder, "image", 2)}
          >
            <InspectableImg
              image={section.image}
              alt=""
              componentStyles={section.componentStyles}
              objectId="image"
              label="Feature Image"
              preview={preview}
              overlay={{ objectId: "image-overlay", label: "Feature Image Overlay" }}
            />
          </div>
          <div className="col-sm-12" style={layerOrderStyle(section.layerOrder, "stats", 3)}>
            <div className="list">
              <ul>{spaced(renderedStats)}</ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function MarketGap({
  section,
  preview = false,
}: {
  section: SectionOf<"marketGap">;
  preview?: boolean;
}) {
  // Not chosen: centred on desktop, beside the first line on smaller screens (as the theme has it).
  const iconAlign = section.bulletIconAlign ?? "auto";
  const points = inspectable(section.componentStyles, "points", "Bullet List", preview, {
    className: cx("jp-mg-list", `jp-mg-align--${iconAlign}`),
  });
  const quoteCard = inspectable(section.componentStyles, "quoteCard", "Quote Card", preview, {
    className: "whiteBox",
  });
  const quoteTitle = inspectable(section.componentStyles, "quoteTitle", "Quote Title", preview);
  const quoteText = inspectable(section.componentStyles, "quoteText", "Quote Text", preview);
  const renderedPoints = section.points.flatMap((p, i) => {
    const item = inspectable(section.componentStyles, `point-${i}`, `Bullet ${i + 1}`, preview, {
      className: "jp-mg-item",
    });
    if (item.omit) return [];
    return [
      <li key={i} {...item.props}>
        <span className="jp-mg-icon" aria-hidden="true">
          {isLucideSrc(section.bulletIcon.src) ? (
            <LucideIconView
              src={section.bulletIcon.src}
              size={18}
              color={section.bulletIcon.iconColor}
              bgColor={section.bulletIcon.iconBgColor}
            />
          ) : (
            <Img image={section.bulletIcon} alt="" />
          )}
        </span>
        <span className="jp-mg-text">{p}</span>
      </li>,
    ];
  });
  return (
    <section
      id={section.anchor}
      className="marketGapSec"
      style={backgroundStyle(section.background)}
    >
      <div className="container">
        <div className="row">
          <div className="col-sm-6">
            <div className="gapInfo">
              <Heading
                eyebrow={section.eyebrow}
                componentStyles={section.componentStyles}
                preview={preview}
              >
                {section.heading}
              </Heading>
              {!points.omit && (
                <ul {...points.props} data-pv-group="points">
                  {spaced(renderedPoints)}
                </ul>
              )}
            </div>
          </div>
          <div className="col-sm-6">
            {!quoteCard.omit && (
              <div {...quoteCard.props}>
                <div className="topImg">
                  <InspectableImg
                    image={section.quoteImage}
                    alt=""
                    componentStyles={section.componentStyles}
                    objectId="quoteImage"
                    label="Quote Image"
                    preview={preview}
                  />{" "}
                </div>
                {!quoteTitle.omit && <h2 {...quoteTitle.props}>{section.quoteTitle}</h2>}
                {!quoteText.omit && (
                  <p {...quoteText.props}>
                    <Rich text={section.quoteText} tag="span" />
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Purpose({
  section,
  preview = false,
}: {
  section: SectionOf<"purpose">;
  preview?: boolean;
}) {
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview);
  const renderedItems = section.items.flatMap((item, i) => {
    const binding = inspectable(
      section.componentStyles,
      `item-${i}`,
      `Highlight ${i + 1}`,
      preview,
    );
    if (binding.omit) return [];
    return [
      <li key={i} {...binding.props}>
        <Img image={item.icon} alt="" /> <span className="purposeLabel">{item.label}</span>
      </li>,
    ];
  });
  return (
    <section id={section.anchor} className="purposeSec" style={backgroundStyle(section.background)}>
      <div className="container">
        <div className="row align-items-center">
          <div className="col-sm-6">
            <div className="purposeInfo jp-flex-col">
              <div style={layerOrderStyle(section.layerOrder, "heading", 0)}>
                <Heading
                  eyebrow={section.eyebrow}
                  componentStyles={section.componentStyles}
                  preview={preview}
                >
                  <Rich text={section.heading} />
                </Heading>
              </div>
              {!text.omit && (
                <p
                  {...text.props}
                  style={{ ...text.props.style, ...layerOrderStyle(section.layerOrder, "text", 1) }}
                >
                  {section.text}
                </p>
              )}
              <SectionExtraItems
                items={section.extraItems}
                componentStyles={section.componentStyles}
                layerOrder={section.layerOrder}
                preview={preview}
              />
            </div>
          </div>
          <div className="col-sm-6">
            <div className="purposeImg">
              <InspectableImg
                image={section.image}
                alt=""
                componentStyles={section.componentStyles}
                objectId="image"
                label="Feature Image"
                preview={preview}
              />{" "}
            </div>
          </div>
          <div className="col-sm-12">
            <ul>{spaced(renderedItems)}</ul>
          </div>
        </div>
      </div>
    </section>
  );
}

type PmsBox = SectionOf<"coreBenefits">["boxes"][number];

function Box({
  box,
  objectId,
  label,
  componentStyles,
  preview,
}: {
  box: PmsBox;
  objectId: string;
  label: string;
  componentStyles: ComponentStylesMap | undefined;
  preview: boolean;
}) {
  const card = inspectable(componentStyles, objectId, label, preview, { className: box.boxClass });
  if (card.omit) return null;
  const boxContent = inspectable(
    componentStyles,
    `${objectId}-content`,
    `${label} Text Group`,
    preview,
    {
      className: "boxInfo",
    },
  );
  const boxTitle = inspectable(componentStyles, `${objectId}-title`, `${label} Heading`, preview);
  const boxText = inspectable(componentStyles, `${objectId}-text`, `${label} Body`, preview);
  const hasTitle = Boolean(box.title?.trim());
  const hasBody = box.paragraphs.some((p) => p.trim().length > 0);
  return (
    <div className={box.column}>
      <div {...card.props}>
        <div className="boxImg">
          <InspectableImg
            image={box.image}
            alt=""
            componentStyles={componentStyles}
            objectId={`${objectId}-image`}
            label={`${label} Image`}
            preview={preview}
          />
          <ImageOverlay
            componentStyles={componentStyles}
            objectId={`${objectId}-overlay`}
            label={`${label} Overlay`}
            preview={preview}
          />
        </div>
        {(hasTitle || hasBody) && !boxContent.omit && (
          <div {...boxContent.props}>
            {hasTitle && !boxTitle.omit && (
              <h4 {...boxTitle.props}>
                <Lines text={box.title!} />
              </h4>
            )}
            {hasBody && !boxText.omit && (
              <div {...boxText.props}>
                {box.paragraphs.map((p, i) => (
                  <p key={i}>
                    <Rich text={p} />
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function CoreBenefits({
  section,
  preview = false,
}: {
  section: SectionOf<"coreBenefits">;
  preview?: boolean;
}) {
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview);
  return (
    <section id={section.anchor} className="coreBenefitSec">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-8">
            <div className="coreInfo text-center">
              <Heading
                eyebrow={section.eyebrow}
                componentStyles={section.componentStyles}
                preview={preview}
              >
                <Rich text={section.heading} />
              </Heading>
              {!text.omit && <p {...text.props}>{section.text}</p>}
            </div>
          </div>
        </div>
        <div className="row pmsBoxMain">
          {section.boxes.map((box, i) => (
            <Box
              key={i}
              box={box}
              objectId={`box-${i}`}
              label={`Benefit Box ${i + 1}`}
              componentStyles={section.componentStyles}
              preview={preview}
            />
          ))}
        </div>
        <div className="row">
          {section.halfBoxes.map((box, i) => (
            <Box
              key={i}
              box={box}
              objectId={`halfBox-${i}`}
              label={`Half Box ${i + 1}`}
              componentStyles={section.componentStyles}
              preview={preview}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export function IdcServices({
  section,
  preview = false,
}: {
  section: SectionOf<"idcServices">;
  preview?: boolean;
}) {
  const renderedItems = section.items.flatMap((item, i) => {
    const binding = inspectable(
      section.componentStyles,
      `item-${i}`,
      `Service Item ${i + 1}`,
      preview,
    );
    if (binding.omit) return [];
    return [
      <li key={i} {...binding.props}>
        <Img image={item.icon} alt="" size={{ width: 64, height: 64 }} />{" "}
        <p>
          <Lines text={item.label} />
        </p>
      </li>,
    ];
  });
  return (
    <section id={section.anchor} className="idcServices">
      <div className="container">
        <div className="row">
          <div className="col-sm-12 text-center">
            <Heading
              eyebrow={section.eyebrow}
              componentStyles={section.componentStyles}
              preview={preview}
            />
            <ul>{spaced(renderedItems)}</ul>
            <InspectableImg
              image={section.image}
              alt=""
              size={{ width: 1188, height: 277 }}
              componentStyles={section.componentStyles}
              objectId="image"
              label="Services Diagram"
              preview={preview}
              overlay={{ objectId: "image-overlay", label: "Services Diagram Overlay" }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
