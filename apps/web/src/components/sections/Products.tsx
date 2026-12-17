import type { ImageAsset, SectionOf } from "@jp/schemas";
import { Icon } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { Rich } from "@/components/ui/Rich";
import { backgroundStyle } from "@/lib/background";
import { cx } from "@/lib/cx";
import { spaced } from "@/lib/spaced";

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

function Heading({ eyebrow, children }: { eyebrow: string; children?: React.ReactNode }) {
  return (
    <h2>
      <span>{eyebrow}</span>
      {children ? <> {children}</> : null}
    </h2>
  );
}

export function ProductIntro({ section }: { section: SectionOf<"productIntro"> }) {
  return (
    <section
      id={section.anchor}
      className={cx("touchSecurSec", section.variant)}
      style={backgroundStyle(section.background)}
    >
      <div className="container">
        <div className="row align-items-center">
          <div className={section.column}>
            <div className="touchSecArea">
              <Heading eyebrow={section.eyebrow}>{section.heading}</Heading>
              <p>{section.text}</p>
            </div>
          </div>
          {section.image && (
            <div className="col-sm-6">
              <Img image={section.image} alt="" />
            </div>
          )}
        </div>
        {section.features && (
          <div className="row">
            {section.features.map((feature) => (
              <div key={feature.title} className="col-sm-4">
                <div className="touchSecureList">
                  <h3>
                    <Img image={feature.icon} alt="" /> {feature.title}
                  </h3>
                  <ul>
                    {spaced(
                      feature.points.map((p) => (
                        <li key={p}>
                          <Icon name="check" /> {p}
                        </li>
                      )),
                    )}
                  </ul>
                </div>
              </div>
            ))}
            {section.note && (
              <div className="col-sm-12">
                <p className="mb-0">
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

export function LogoRow({ section }: { section: SectionOf<"logoRow"> }) {
  return (
    <section className="trustedArea">
      <div className="container">
        <div className="row align-items-center">
          <div className="col-sm-12">
            <ul>
              <li>
                <h3>{section.title}</h3>
              </li>
              {spaced(
                section.logos.map((logo, i) => (
                  <li key={i}>
                    <Img image={logo} alt="" />
                  </li>
                )),
              )}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ModuleCards({ section }: { section: SectionOf<"moduleCards"> }) {
  return (
    <section id={section.anchor} className="greenSec" style={backgroundStyle(section.background)}>
      <div className="container">
        <div className="row">
          <div className="col-sm-12">
            <Heading eyebrow={section.eyebrow}>{section.heading}</Heading>
          </div>
          {section.cards.map((card, i) => (
            <div key={i} className="col-sm-4">
              <div className="grayBox">
                <h4>
                  <Lines text={card.title} />
                </h4>
                <p>{card.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ChallengeCards({ section }: { section: SectionOf<"challengeCards"> }) {
  return (
    <section id={section.anchor} className="challangeSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-12">
            <Heading eyebrow={section.eyebrow} />
          </div>
          {section.cards.map((card) => (
            <div key={card.title} className="col-sm-6">
              <div className="chalangeGrayBox" style={backgroundStyle(card.background)}>
                <h4>
                  <Img image={card.icon} alt="" /> {card.title}
                </h4>
                <p>
                  <Rich text={card.text} />
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FingerprintFeatures({ section }: { section: SectionOf<"fingerprintFeatures"> }) {
  return (
    <section id={section.anchor} className="biomatSec" style={backgroundStyle(section.background)}>
      <div className="container">
        <div className="row">
          <div className="col-sm-4 d-flex align-items-end">
            <Img image={section.image} alt="" />
          </div>
          <div className="col-sm-8 d-flex align-items-center pl-5">
            <div className="bioCnt">
              <Heading eyebrow={section.eyebrow}>{section.heading}</Heading>
              <p>
                <Lines text={section.text} />
              </p>
              {section.groups.map((group, i) => (
                <FeatureGroup key={i} group={group} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureGroup({ group }: { group: { title?: string; items: IconItem[] } }) {
  return (
    <>
      {group.title && <h6>{group.title}</h6>}
      <IconList items={group.items} />
    </>
  );
}

export function FaceFeatures({ section }: { section: SectionOf<"faceFeatures"> }) {
  return (
    <section id={section.anchor} className="faceSec" style={backgroundStyle(section.background)}>
      <div className="container">
        <div className="row">
          <div className="col-sm-12 text-center mb-5 pb-3">
            <Img image={section.image} alt="" size={{ width: 500 }} />
          </div>
          <div className="col-sm-7">
            <div className="faceContent">
              <Heading eyebrow={section.eyebrow}>{section.heading}</Heading>
              <p>{section.text}</p>
            </div>
          </div>
          <div className="col-sm-5">
            <div className="faeList">
              <h6>{section.listTitle}</h6>
              <IconList items={section.items} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ImageBlock({ section }: { section: SectionOf<"imageBlock"> }) {
  return (
    <section id={section.anchor} className={section.className}>
      <div className="container">
        <div className="row">
          <div className="col-sm-12 text-center">
            <Heading eyebrow={section.eyebrow} />
            <Img image={section.image} alt="" size={section.size ?? false} />
          </div>
        </div>
      </div>
    </section>
  );
}

export function OcrFeatures({ section }: { section: SectionOf<"ocrFeatures"> }) {
  return (
    <section className="secOCRsec" style={backgroundStyle(section.background)}>
      <div className="container">
        <div className="row">
          <div className="col-sm-5">
            <div className="mobileCnt">
              <Heading eyebrow={section.eyebrow}>{section.heading}</Heading>
              <p>{section.text}</p>
            </div>
          </div>
          <div className="col-sm-6 offset-1">
            <Img image={section.image} alt="" />
          </div>
          <div className="col-sm-5">
            <FeatureGroup group={section.features} />
          </div>
          <div className="col-sm-6">
            <FeatureGroup group={section.technical} />
          </div>
        </div>
        <div className="row">
          <div className="col-sm-12">
            <div className="dataFlowArea">
              <Heading eyebrow={section.flowTitle} />
              <Img image={section.flowImage} alt="" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductStats({ section }: { section: SectionOf<"productStats"> }) {
  return (
    <section className="csSec">
      <div className="container">
        <div className="row">
          <div className="col-sm-6">
            <Heading eyebrow={section.eyebrow}>
              <Lines text={section.heading} />
            </Heading>
            <p>{section.text}</p>
          </div>
          <div className="col-sm-6 text-center">
            <Img image={section.image} alt="" />
          </div>
          <div className="col-sm-12">
            <div className="list">
              <ul>
                {spaced(
                  section.stats.map((stat) => (
                    <li key={stat.value + stat.label}>
                      <h6>{stat.value}</h6>
                      <p>
                        <Lines text={stat.label} />
                      </p>
                    </li>
                  )),
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function MarketGap({ section }: { section: SectionOf<"marketGap"> }) {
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
              <Heading eyebrow={section.eyebrow}>{section.heading}</Heading>
              <ul>
                {spaced(
                  section.points.map((p) => (
                    <li key={p}>
                      <Img image={section.bulletIcon} alt="" /> {p}
                    </li>
                  )),
                )}
              </ul>
            </div>
          </div>
          <div className="col-sm-6">
            <div className="whiteBox">
              <div className="topImg">
                <Img image={section.quoteImage} alt="" />{" "}
              </div>
              <h2>{section.quoteTitle}</h2>
              <p>
                <Rich text={section.quoteText} tag="span" />
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Purpose({ section }: { section: SectionOf<"purpose"> }) {
  return (
    <section id={section.anchor} className="purposeSec" style={backgroundStyle(section.background)}>
      <div className="container">
        <div className="row align-items-center">
          <div className="col-sm-6">
            <div className="purposeInfo">
              <Heading eyebrow={section.eyebrow}>
                <Rich text={section.heading} />
              </Heading>
              <p>{section.text}</p>
            </div>
          </div>
          <div className="col-sm-6">
            <div className="purposeImg">
              <Img image={section.image} alt="" />{" "}
            </div>
          </div>
          <div className="col-sm-12">
            <ul>
              {spaced(
                section.items.map((item, i) => (
                  <li key={i}>
                    <Img image={item.icon} alt="" /> {item.label}
                  </li>
                )),
              )}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

type PmsBox = SectionOf<"coreBenefits">["boxes"][number];

function Box({ box }: { box: PmsBox }) {
  return (
    <div className={box.column}>
      <div className={box.boxClass}>
        <div className="boxImg">
          <Img image={box.image} alt="" />
        </div>
        {box.title && (
          <div className="boxInfo">
            <h4>
              <Lines text={box.title} />
            </h4>
            {box.paragraphs.map((p, i) => (
              <p key={i}>
                <Rich text={p} />
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function CoreBenefits({ section }: { section: SectionOf<"coreBenefits"> }) {
  return (
    <section id={section.anchor} className="coreBenefitSec">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-8">
            <div className="coreInfo text-center">
              <Heading eyebrow={section.eyebrow}>
                <Rich text={section.heading} />
              </Heading>
              <p>{section.text}</p>
            </div>
          </div>
        </div>
        <div className="row pmsBoxMain">
          {section.boxes.map((box, i) => (
            <Box key={i} box={box} />
          ))}
        </div>
        <div className="row">
          {section.halfBoxes.map((box, i) => (
            <Box key={i} box={box} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function IdcServices({ section }: { section: SectionOf<"idcServices"> }) {
  return (
    <section id={section.anchor} className="idcServices">
      <div className="container">
        <div className="row">
          <div className="col-sm-12 text-center">
            <Heading eyebrow={section.eyebrow} />
            <ul>
              {spaced(
                section.items.map((item, i) => (
                  <li key={i}>
                    <Img image={item.icon} alt="" size={{ width: 64, height: 64 }} />{" "}
                    <p>
                      <Lines text={item.label} />
                    </p>
                  </li>
                )),
              )}
            </ul>
            <Img image={section.image} alt="" size={{ width: 1188, height: 277 }} />
          </div>
        </div>
      </div>
    </section>
  );
}
