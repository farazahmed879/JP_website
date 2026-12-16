import type { SectionOf } from "@jp/schemas";
import { Lines } from "@/components/ui/Lines";
import { Slider } from "@/components/ui/Slider";
import { cx } from "@/lib/cx";

/** Home hero (.bannerSlider): Slick settings copied from the theme's scripts.js. */
export function HeroSlider({ section }: { section: SectionOf<"heroSlider"> }) {
  return (
    <Slider
      className="bannerSlider"
      as="section"
      label="Highlights"
      settings={{ dots: true, arrows: false, speed: 300, infinite: true }}
    >
      {section.slides.map((slide, i) => (
        <section key={i} className={cx("bannerSec", slide.variant)}>
          <div className="container">
            <div className="row align-items-center">
              <div className="col-sm-6">
                <div className="banInfo" data-aos={slide.animate ? "fade-up" : undefined}>
                  {/* Every slide uses <h1> like the live site (theme styles `.banInfo h1`). SEO: Phase 5. */}
                  <h1>
                    <Lines text={slide.title} />
                  </h1>
                  <p className={slide.fullWidthText ? "pr-0" : undefined}>{slide.text}</p>
                  <div className="banBtn">
                    <a href="#" className="generalFormBtn">
                      {slide.buttonLabel}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      ))}
    </Slider>
  );
}
