import type { SectionOf } from "@jp/schemas";
import { backgroundStyle } from "@/lib/background";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { Rich } from "@/components/ui/Rich";
import { cx } from "@/lib/cx";
import { Accordion } from "./Accordion";
import { spaced } from "@/lib/spaced";
import { inspectable } from "./componentStyle";

/** Our Company page sections. */

export function StoryValues({
  section,
  preview = false,
}: {
  section: SectionOf<"storyValues">;
  preview?: boolean;
}) {
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview);
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview);
  const text = inspectable(section.componentStyles, "text", "Story Copy", preview, {
    className: "mb-0",
  });
  const valuesCard = inspectable(section.componentStyles, "valuesCard", "Values Card", preview, {
    className: "greenOverwhite",
  });
  const valuesTitle = inspectable(section.componentStyles, "valuesTitle", "Values Title", preview);
  const renderedValues = section.values.flatMap((value, i) => {
    const item = inspectable(section.componentStyles, `value-${i}`, `Value ${i + 1}`, preview);
    if (item.omit) return [];
    const title = inspectable(
      section.componentStyles,
      `value-${i}-title`,
      `Value ${i + 1} Title`,
      preview,
    );
    const valText = inspectable(
      section.componentStyles,
      `value-${i}-text`,
      `Value ${i + 1} Copy`,
      preview,
    );
    return [
      <li key={value.title + i} {...item.props}>
        <Img image={value.icon} alt="" /> {!title.omit && <h4 {...title.props}>{value.title}</h4>}{" "}
        {!valText.omit && <p {...valText.props}>{value.text}</p>}
      </li>,
    ];
  });
  const infoGroup = inspectable(
    section.componentStyles,
    "info-content",
    "Intro Text Group",
    preview,
    {
      className: "infoBox",
    },
  );
  return (
    <section className="greenSec aboutGreen">
      <div className="container">
        <div className="row">
          <div className="col-sm-12">
            <div className="greenBg">
              <div className="row align-items-center">
                <div className="col-sm-6">
                  {!infoGroup.omit && (
                    <div {...infoGroup.props}>
                      {(!eyebrow.omit || !heading.omit) && (
                        <h2 style={{ textTransform: "none" }}>
                          {!eyebrow.omit && <span {...eyebrow.props}>{section.eyebrow}</span>}
                          {!heading.omit && (
                            <>
                              {" "}
                              <data
                                value=""
                                {...heading.props}
                                className={cx("jp-h-text", heading.props.className)}
                              >
                                {section.heading}
                              </data>
                            </>
                          )}
                        </h2>
                      )}
                      {!text.omit && <p {...text.props}>{section.text}</p>}
                    </div>
                  )}
                </div>
                <div className="col-sm-6">
                  {!valuesCard.omit && (
                    <div {...valuesCard.props}>
                      {!valuesTitle.omit && (
                        <h6 {...valuesTitle.props}>
                          <span>{section.valuesTitle}</span>
                        </h6>
                      )}
                      <ul>{spaced(renderedValues)}</ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Beliefs({
  section,
  preview = false,
}: {
  section: SectionOf<"beliefs">;
  preview?: boolean;
}) {
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview);
  return (
    <section className="darkBrownSec">
      <div className="container">
        <div className="row">
          <div className="col-12">
            <div className="aboutDarkBg" style={backgroundStyle(section.background)}>
              {!eyebrow.omit && <h6 {...eyebrow.props}>{section.eyebrow}</h6>}
              <div className="tabInfoDtl">
                <div className="row">
                  {section.items.map((item, i) => {
                    const card = inspectable(
                      section.componentStyles,
                      `item-${i}`,
                      `Belief ${i + 1}`,
                      preview,
                      { className: "tabInfo" },
                    );
                    if (card.omit) return null;
                    const itemTitle = inspectable(
                      section.componentStyles,
                      `item-${i}-title`,
                      `Belief ${i + 1} Title`,
                      preview,
                    );
                    const itemText = inspectable(
                      section.componentStyles,
                      `item-${i}-text`,
                      `Belief ${i + 1} Copy`,
                      preview,
                    );
                    return (
                      <div key={i} className="col-sm-2">
                        <div {...card.props}>
                          {!itemTitle.omit && <h4 {...itemTitle.props}>{item.title}</h4>}
                          {!itemText.omit && (
                            <p {...itemText.props}>
                              <Lines text={item.text} />
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Principles({
  section,
  preview = false,
}: {
  section: SectionOf<"principles">;
  preview?: boolean;
}) {
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview);
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview);
  return (
    <section className="valuePrincipalSec">
      <div className="container">
        {(!eyebrow.omit || !heading.omit) && (
          <div className="row">
            <div className="col-sm-12">
              <h2>
                {!eyebrow.omit && <span {...eyebrow.props}>{section.eyebrow}</span>}
                {!heading.omit && (
                  <>
                    {" "}
                    <data
                      value=""
                      {...heading.props}
                      className={cx("jp-h-text", heading.props.className)}
                    >
                      <Lines text={section.heading} />
                    </data>
                  </>
                )}
              </h2>
            </div>
          </div>
        )}
        <div className="row">
          {section.columns.map((column, c) => (
            <div key={c} className="col-sm-4">
              {column.map((box, i) => {
                const card = inspectable(
                  section.componentStyles,
                  `box-${c}-${i}`,
                  `Principle ${c + 1}.${i + 1}`,
                  preview,
                  { className: cx("valuPriciplBox", i === column.length - 1 && "mb-0") },
                );
                if (card.omit) return null;
                const boxTitle = inspectable(
                  section.componentStyles,
                  `box-${c}-${i}-title`,
                  `Principle ${c + 1}.${i + 1} Title`,
                  preview,
                );
                const boxText = inspectable(
                  section.componentStyles,
                  `box-${c}-${i}-text`,
                  `Principle ${c + 1}.${i + 1} Copy`,
                  preview,
                );
                return (
                  <div key={box.title + i} {...card.props}>
                    {!boxTitle.omit && (
                      <h5 {...boxTitle.props}>
                        <i>
                          <Img image={box.icon} alt="" size={{ width: 40, height: 40 }} />
                        </i>{" "}
                        {box.title}
                      </h5>
                    )}
                    {!boxText.omit && <p {...boxText.props}>{box.text}</p>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function WhyWork({
  section,
  preview = false,
}: {
  section: SectionOf<"whyWork">;
  preview?: boolean;
}) {
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview);
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview);
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview);
  const accordion = inspectable(section.componentStyles, "accordion", "Accordion", preview, {
    className: "partnerTabs",
  });
  const accordionTitle = inspectable(
    section.componentStyles,
    "accordionTitle",
    "Accordion Title",
    preview,
  );
  return (
    <section className="whyWorkSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-6">
            <div className="whyWorkInfo">
              {(!eyebrow.omit || !heading.omit) && (
                <h2>
                  {!eyebrow.omit && <span {...eyebrow.props}>{section.eyebrow}</span>}
                  {!heading.omit && (
                    <>
                      {" "}
                      <data
                        value=""
                        {...heading.props}
                        className={cx("jp-h-text", heading.props.className)}
                      >
                        <Rich text={section.heading} tag="strong" />
                      </data>
                    </>
                  )}
                </h2>
              )}
              {!text.omit && <p {...text.props}>{section.text}</p>}
            </div>
          </div>
          <div className="col-sm-6">
            {!accordion.omit && (
              <div {...accordion.props}>
                {!accordionTitle.omit && (
                  <h3 {...accordionTitle.props}>{section.accordionTitle}</h3>
                )}
                <Accordion
                  componentStyles={section.componentStyles}
                  itemIdPrefix="whyWork-item"
                  itemLabelPrefix="Item"
                  preview={preview}
                  items={section.items.map((item) => ({
                    head: <h5>{item.title}</h5>,
                    body: <ul>{spaced(item.points.map((p) => <li key={p}>{p}</li>))}</ul>,
                  }))}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ServiceAccordion({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceAccordion">;
  preview?: boolean;
}) {
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview);
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview, {
    style: { textTransform: "none" },
  });
  const accordion = inspectable(section.componentStyles, "accordion", "Accordion", preview);
  return (
    <section className="borAccordianSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-5">
            {!heading.omit && <h2 {...heading.props}>{section.heading}</h2>}
            {!text.omit && <p {...text.props}>{section.text}</p>}
          </div>
          <div className="col-sm-6 offset-1">
            {!accordion.omit && (
              <div {...accordion.props}>
                <Accordion
                  componentStyles={section.componentStyles}
                  itemIdPrefix="serviceAccordion-item"
                  itemLabelPrefix="Track"
                  preview={preview}
                  items={section.items.map((item) => ({
                    head: (
                      <>
                        <h5>
                          <Img image={item.icon} alt="" /> {item.title}
                        </h5>
                        <p>{item.summary}</p>
                      </>
                    ),
                    body: <ul>{spaced(item.points.map((p) => <li key={p}>{p}</li>))}</ul>,
                  }))}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
