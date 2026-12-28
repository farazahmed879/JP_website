import type { SectionOf } from "@jp/schemas";
import { backgroundStyle } from "@/lib/background";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";
import { inspectable, resolveBackgroundImageFraming } from "./componentStyle";
import { ImageOverlay } from "./ImageOverlay";

/** "Join Our Team" half image section (.halfSec.home); the button opens the career popup. */
export function JoinTeam({
  section,
  preview = false,
}: {
  section: SectionOf<"joinTeam">;
  preview?: boolean;
}) {
  const heading = inspectable(section.componentStyles, "heading", "Heading", preview);
  const eyebrow = inspectable(section.componentStyles, "eyebrow", "Eyebrow", preview);
  const text = inspectable(section.componentStyles, "text", "Body Copy", preview);
  const button = inspectable(section.componentStyles, "button", "CTA Button", preview, {
    className: "JoinOurTeamBtn",
  });
  const photo = inspectable(section.componentStyles, "photo", "Team Photo", preview, {
    className: "imgArea",
    style: {
      ...backgroundStyle(section.photo),
      ...resolveBackgroundImageFraming(section.componentStyles, "photo"),
    },
  });
  return (
    <section
      className="halfSec home"
      style={{
        ...backgroundStyle(section.background),
        ...resolveBackgroundImageFraming(section.componentStyles, "__section__"),
      }}
    >
      <ImageOverlay
        componentStyles={section.componentStyles}
        objectId="background-overlay"
        label="Background Overlay"
        preview={preview}
      />
      <div className="container-fluid">
        <div className="row">
          <div className="col-sm-6">
            <div className="leftContectArea">
              <div>
                {(!eyebrow.omit || !heading.omit) && (
                  <h2 data-aos="fade-right">
                    {!eyebrow.omit && <span {...eyebrow.props}>{section.eyebrow}</span>}
                    {!heading.omit && (
                      <data
                        value=""
                        {...heading.props}
                        className={cx("jp-h-text", heading.props.className)}
                      >
                        {section.heading}
                      </data>
                    )}
                  </h2>
                )}
                {!text.omit && (
                  <p data-aos-delay="50" data-aos="fade-right" {...text.props}>
                    {section.text}
                  </p>
                )}
                {!button.omit && (
                  <p style={{ maxWidth: "inherit" }}>
                    <a
                      data-aos-delay="100"
                      data-aos="fade-right"
                      href="#"
                      {...button.props}
                      data-form-category="careers"
                      data-form-name="Home Page (Join the team)"
                    >
                      {section.buttonLabel} <Icon name="chevron-right" />
                    </a>
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="col-sm-6">
            {!photo.omit && (
              <div {...photo.props}>
                <ImageOverlay
                  componentStyles={section.componentStyles}
                  objectId="photo-overlay"
                  label="Photo Overlay"
                  preview={preview}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
