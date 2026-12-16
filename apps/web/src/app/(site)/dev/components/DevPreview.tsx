"use client";

import { useState } from "react";
import { FormPopup } from "@/components/site/Popups";
import { Collapse } from "@/components/ui/Collapse";
import { Icon } from "@/components/ui/Icon";
import { Marquee } from "@/components/ui/Marquee";
import { Slider } from "@/components/ui/Slider";

const logos = ["22", "21", "20", "19", "18"];

export function DevPreview() {
  const [faq, setFaq] = useState<number | null>(0);

  return (
    <>
      {/* Hero slider: same markup and settings as the live home page (.bannerSlider). */}
      <Slider
        className="bannerSlider"
        as="section"
        label="Highlights"
        settings={{ dots: true, arrows: false, speed: 300 }}
      >
        <section className="bannerSec">
          <div className="container">
            <div className="row align-items-center">
              <div className="col-sm-6">
                <div className="banInfo" data-aos="fade-up">
                  <h1>
                    Turning your <br />
                    ideas into reality
                  </h1>
                  <p>You focus on business while we take care of your tech</p>
                  <div className="banBtn">
                    <a href="#" className="generalFormBtn">
                      Let&apos;s Build Together
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="bannerSec bannerTwo">
          <div className="container">
            <div className="row align-items-center">
              <div className="col-sm-6">
                <div className="banInfo">
                  <h1>Technology Execution Company</h1>
                </div>
              </div>
            </div>
          </div>
        </section>
      </Slider>

      <div className="container" style={{ padding: "60px 15px" }}>
        <h2>Icons</h2>
        <p>
          <Icon name="chevron-down" /> <Icon name="chevron-right" /> <Icon name="arrow-right" />{" "}
          <Icon name="check" />
        </p>

        <h2>Marquee</h2>
        <Marquee className="giendTopLogos" label="Clients">
          {logos.map((n) => (
            // eslint-disable-next-line @next/next/no-img-element -- preview only
            <img key={n} src={`/uploads/2026/07/${n}.png`} alt="" height={40} />
          ))}
        </Marquee>

        <h2 style={{ marginTop: 40 }}>Accordion</h2>
        <div className="faqs-section">
          {["What do you build?", "Where are you based?"].map((q, i) => (
            <div key={q}>
              <div
                className={`faq-content--question${faq === i ? " active" : ""}`}
                role="button"
                tabIndex={0}
                aria-expanded={faq === i}
                onClick={() => setFaq(faq === i ? null : i)}
              >
                {q}
              </div>
              <Collapse open={faq === i} className="faq-content--answer">
                <p>Answer text stays in the HTML when closed, so it is indexable.</p>
              </Collapse>
            </div>
          ))}
        </div>

        <h2 style={{ marginTop: 40 }}>Popup</h2>
        <a href="#" className="partnerFormBtn">
          Become A Partner
        </a>
      </div>

      <FormPopup name="partnerForm" label="Partnership form">
        <div className="row">
          <div className="col-sm-6">
            <h4>Partnerships strengthening our offerings</h4>
          </div>
        </div>
      </FormPopup>
    </>
  );
}
