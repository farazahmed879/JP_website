import type { SectionOf } from "@jp/schemas";
import { Icon } from "@/components/ui/Icon";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { Slider } from "@/components/ui/Slider";
import { getCaseStudies } from "@/content";
import { cx } from "@/lib/cx";

/** "Success stories" carousel (.postListSec): Slick settings copied from the theme's scripts.js. */
export async function CaseStudies({ section }: { section: SectionOf<"caseStudies"> }) {
  const studies = await getCaseStudies();
  return (
    <section className="postListSec">
      <div className="container postlist">
        <div className="row">
          <div className="col-sm-8">
            <h2>{section.heading}</h2>
          </div>
          <div className="col-sm-4"></div>
        </div>
        <Slider
          className="row servBloSlider"
          label={section.heading}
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
            { breakpoint: 800, settings: { slidesToShow: 1, arrows: false, dots: true } },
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
          {studies.map((study, i) => (
            <div key={study.id} className="col-sm-4">
              <div className={cx("post-single-list", i === 0 && "tabPad0")}>
                <div className="postImgArea">
                  <h6>
                    <Lines text={study.client} />
                  </h6>
                  <Img image={study.image} alt="" />
                </div>
                <div className="postInfo">
                  <h4>
                    <Lines text={study.title} />
                  </h4>
                  <p>{study.summary}</p>
                  <a href={study.pdfUrl} target="_blank" rel="noopener">
                    View Casestudy <Icon name="chevron-right" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </Slider>
      </div>
    </section>
  );
}
