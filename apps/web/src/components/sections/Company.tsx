import type { SectionOf } from "@jp/schemas";
import { backgroundStyle } from "@/lib/background";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { Rich } from "@/components/ui/Rich";
import { cx } from "@/lib/cx";
import { Accordion } from "./Accordion";
import { spaced } from "@/lib/spaced";

/** Our Company page sections. */

export function StoryValues({ section }: { section: SectionOf<"storyValues"> }) {
  return (
    <section className="greenSec aboutGreen">
      <div className="container">
        <div className="row">
          <div className="col-sm-12">
            <div className="greenBg">
              <div className="row align-items-center">
                <div className="col-sm-6">
                  <div className="infoBox">
                    <h2 style={{ textTransform: "none" }}>
                      <span>{section.eyebrow}</span> {section.heading}
                    </h2>
                    <p className="mb-0">{section.text}</p>
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="greenOverwhite">
                    <h6>
                      <span>{section.valuesTitle}</span>
                    </h6>
                    <ul>
                      {spaced(
                        section.values.map((value) => (
                          <li key={value.title}>
                            <Img image={value.icon} alt="" /> <h4>{value.title}</h4>{" "}
                            <p>{value.text}</p>
                          </li>
                        )),
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Beliefs({ section }: { section: SectionOf<"beliefs"> }) {
  return (
    <section className="darkBrownSec">
      <div className="container">
        <div className="row">
          <div className="col-12">
            <div className="aboutDarkBg" style={backgroundStyle(section.background)}>
              <h6>{section.eyebrow}</h6>
              <div className="tabInfoDtl">
                <div className="row">
                  {section.items.map((item, i) => (
                    <div key={i} className="col-sm-2">
                      <div className="tabInfo">
                        <h4>{item.title}</h4>
                        <p>
                          <Lines text={item.text} />
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Principles({ section }: { section: SectionOf<"principles"> }) {
  return (
    <section className="valuePrincipalSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-12">
            <h2>
              <span>{section.eyebrow}</span> <Lines text={section.heading} />
            </h2>
          </div>
        </div>
        <div className="row">
          {section.columns.map((column, c) => (
            <div key={c} className="col-sm-4">
              {column.map((box, i) => (
                <div
                  key={box.title}
                  className={cx("valuPriciplBox", i === column.length - 1 && "mb-0")}
                >
                  <h5>
                    <i>
                      <Img image={box.icon} alt="" size={{ width: 40, height: 40 }} />
                    </i>{" "}
                    {box.title}
                  </h5>
                  <p>{box.text}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function WhyWork({ section }: { section: SectionOf<"whyWork"> }) {
  return (
    <section className="whyWorkSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-6">
            <div className="whyWorkInfo">
              <h2>
                <span>{section.eyebrow}</span> <Rich text={section.heading} tag="strong" />
              </h2>
              <p>{section.text}</p>
            </div>
          </div>
          <div className="col-sm-6">
            <div className="partnerTabs">
              <h3>{section.accordionTitle}</h3>
              <Accordion
                items={section.items.map((item) => ({
                  head: <h5>{item.title}</h5>,
                  body: <ul>{spaced(item.points.map((p) => <li key={p}>{p}</li>))}</ul>,
                }))}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ServiceAccordion({ section }: { section: SectionOf<"serviceAccordion"> }) {
  return (
    <section className="borAccordianSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-5">
            <h2>{section.heading}</h2>
            <p style={{ textTransform: "none" }}>{section.text}</p>
          </div>
          <div className="col-sm-6 offset-1">
            <Accordion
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
        </div>
      </div>
    </section>
  );
}
