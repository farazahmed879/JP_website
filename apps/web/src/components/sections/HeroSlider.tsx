import { type SectionOf, heroSlidePicture } from "@jp/schemas";
import { Lines } from "@/components/ui/Lines";
import { Slider } from "@/components/ui/Slider";
import { preload } from "react-dom";
import { backgroundStyle } from "@/lib/background";
import { cx } from "@/lib/cx";
import { inspectable, resolveBackgroundImageFraming } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";

/** Home hero (.bannerSlider): Slick settings copied from the theme's scripts.js. */
export function HeroSlider({
  section,
  preview = false,
}: {
  section: SectionOf<"heroSlider">;
  preview?: boolean;
}) {
  // The first slide's background is the home page's largest paint: fetch it before the CSS.
  const first = section.slides[0];
  if (first)
    preload(first.background?.src ?? heroSlidePicture(first.variant), {
      as: "image",
      fetchPriority: "high",
    });
  return (
    <Slider
      className="bannerSlider"
      as="section"
      label="Highlights"
      preview={preview}
      settings={{ dots: true, arrows: false, speed: 300, infinite: true }}
    >
      {section.slides.map((slide, i) => {
        const title = inspectable(
          section.componentStyles,
          `slide-${i}-title`,
          `Slide ${i + 1} Heading`,
          preview,
        );
        const text = inspectable(
          section.componentStyles,
          `slide-${i}-text`,
          `Slide ${i + 1} Copy`,
          preview,
          { className: slide.fullWidthText ? "pr-0" : undefined },
        );
        const button = inspectable(
          section.componentStyles,
          `slide-${i}-button`,
          `Slide ${i + 1} CTA`,
          preview,
          { className: "generalFormBtn" },
        );
        const slideBox = inspectable(
          section.componentStyles,
          `slide-${i}`,
          `Slide ${i + 1}`,
          preview,
          {
            className: cx("bannerSec", "jp-ov-managed", slide.variant),
            style: {
              ...backgroundStyle(slide.background),
              ...resolveBackgroundImageFraming(section.componentStyles, "__section__"),
              ...resolveBackgroundImageFraming(section.componentStyles, `slide-${i}`),
            },
          },
        );
        if (slideBox.omit) return null;
        return (
          <section key={i} {...slideBox.props}>
            <ImageOverlay
              componentStyles={section.componentStyles}
              objectId={`slide-${i}-overlay`}
              label={`Slide ${i + 1} Overlay`}
              preview={preview}
              className="jp-img-overlay--hero"
            />
            <div className="container">
              <div className="row align-items-center">
                <div className="col-sm-6">
                  <div className="banInfo" data-aos={slide.animate ? "fade-up" : undefined}>
                    {/* Every slide uses <h1> like the live site (theme styles `.banInfo h1`). SEO: Phase 5. */}
                    {!title.omit && (
                      <h1 {...title.props}>
                        <Lines text={slide.title} />
                      </h1>
                    )}
                    {!text.omit && <p {...text.props}>{slide.text}</p>}
                    {!button.omit && (
                      <div className="banBtn">
                        <a
                          href="#"
                          {...button.props}
                          data-form-category="project_pitch"
                          data-form-name="Home Page (Slider - Let's build together)"
                        >
                          {slide.buttonLabel}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </Slider>
  );
}
