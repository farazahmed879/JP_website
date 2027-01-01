import type { SectionOf } from "@jp/schemas";
import { Icon } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { Slider } from "@/components/ui/Slider";
import { getCaseStudies } from "@/content";
import { cx } from "@/lib/cx";
import { inspectable } from "./componentStyle";

/** "Success stories" carousel (.postListSec): Slick settings copied from the theme's scripts.js. */
export async function CaseStudies({
  section,
  preview = false,
}: {
  section: SectionOf<"caseStudies">;
  preview?: boolean;
}) {
  const studies = await getCaseStudies();
  const heading = inspectable(section.componentStyles, "heading", "Section Heading", preview);
  const carousel = inspectable(
    section.componentStyles,
    "carousel",
    "Case Studies Carousel",
    preview,
  );
  return (
    <section className="postListSec">
      <div className="container postlist">
        {!heading.omit && (
          <div className="row">
            <div className="col-sm-8">
              <h2 {...heading.props}>{section.heading}</h2>
            </div>
            <div className="col-sm-4"></div>
          </div>
        )}
        {!carousel.omit && (
          <div {...carousel.props}>
            <Slider
              className="row servBloSlider"
              label={section.heading}
              preview={preview}
              settings={{
                dots: false,
                infinite: true,
                arrows: true,
                autoplay: true,
                autoplaySpeed: 2000,
                speed: 300,
                slidesToShow: 3,
                slidesToScroll: 1,
              }}
              responsive={[
                { breakpoint: 1026, settings: { slidesToShow: 2 } },
                { breakpoint: 560, settings: { slidesToShow: 1, arrows: false, dots: true } },
              ]}
              arrowClasses={["pull-left", "pull-right"]}
              prevArrow={
                // eslint-disable-next-line @next/next/no-img-element -- svg arrow
                <img src="/assets/images/slider-left-arrow.svg" width={40} height={40} alt="" />
              }
              nextArrow={
                // eslint-disable-next-line @next/next/no-img-element -- svg arrow
                <img src="/assets/images/slider-right-arrow.svg" alt="" />
              }
            >
              {studies.map((study, i) => {
                const card = inspectable(
                  section.componentStyles,
                  `study-${i}`,
                  `Case Study ${i + 1}`,
                  preview,
                  { className: cx("post-single-list", i === 0 && "tabPad0") },
                );
                if (card.omit) return null;
                const client = inspectable(
                  section.componentStyles,
                  `study-${i}-client`,
                  `Case Study ${i + 1} Client`,
                  preview,
                );
                const title = inspectable(
                  section.componentStyles,
                  `study-${i}-title`,
                  `Case Study ${i + 1} Title`,
                  preview,
                );
                const summary = inspectable(
                  section.componentStyles,
                  `study-${i}-summary`,
                  `Case Study ${i + 1} Summary`,
                  preview,
                );
                const content = inspectable(
                  section.componentStyles,
                  `study-${i}-content`,
                  `Case Study ${i + 1} Text Group`,
                  preview,
                  { className: "postInfo" },
                );
                const link = inspectable(
                  section.componentStyles,
                  `study-${i}-link`,
                  `Case Study ${i + 1} Link`,
                  preview,
                );
                return (
                  <div key={study.id} className="col-sm-4">
                    <div {...card.props}>
                      <div className="postImgArea">
                        {!client.omit && (
                          <h6 {...client.props}>
                            <Lines text={study.client} />
                          </h6>
                        )}
                        <Img image={study.image} alt="" />
                      </div>
                      {!content.omit && (
                        <div {...content.props}>
                          {!title.omit && (
                            <h4 {...title.props}>
                              <Lines text={study.title} />
                            </h4>
                          )}
                          {!summary.omit && <p {...summary.props}>{study.summary}</p>}
                          {!link.omit && (
                            <a href={study.pdfUrl} target="_blank" rel="noopener" {...link.props}>
                              View Case Study <Icon name="chevron-right" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </Slider>
          </div>
        )}
      </div>
    </section>
  );
}
