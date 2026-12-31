"use client";

import { WEBSITE_FORMS_REGISTRY, getDefaultFormConfig, type PublicFormConfig } from "@jp/schemas";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { CareerForm } from "@/components/forms/CareerForm";
import { ContactForm } from "@/components/forms/ContactForm";
import { PartnerForm } from "@/components/forms/PartnerForm";
import { PopupProvider } from "@/components/site/Popups";

export type FormPreviewMessage = {
  type: "jp-form-preview:update";
  formId: string;
  config: PublicFormConfig;
  selectedFieldKey?: string | null;
};

type FormVisualKind = "main-cta" | "contact-page" | "popup-contact" | "partner" | "careers";

function getVisualKind(formId: string): FormVisualKind {
  const placement = WEBSITE_FORMS_REGISTRY.find((f) => f.id === formId);
  if (placement?.formCategory === "careers") return "careers";
  if (placement?.formCategory === "partnership") return "partner";
  if (formId === "contact-main-cta") return "contact-page";
  if (formId.endsWith("-main-cta")) return "main-cta";
  return "popup-contact";
}

function toPublicDefault(formId: string): PublicFormConfig {
  const { recipientEmails: _omit, ...pub } = getDefaultFormConfig(formId);
  return pub;
}

/**
 * Isolated live canvas inside `/admin/live-preview/form`: renders the actual website form using
 * real site CSS, updates live as the admin edits fields/dropdowns, and supports click-to-select
 * between the preview and the right-hand properties inspector.
 */
export function FormPreviewFrame({ initialFormId }: { initialFormId: string }) {
  const [formId, setFormId] = useState(initialFormId);
  const [config, setConfig] = useState<PublicFormConfig>(() => toPublicDefault(initialFormId));
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);
  const [submitNote, setSubmitNote] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin) return;
      const msg = event.data as Partial<FormPreviewMessage> | null;
      if (!msg || msg.type !== "jp-form-preview:update") return;
      if (typeof msg.formId === "string" && msg.formId) setFormId(msg.formId);
      if (msg.config) setConfig(msg.config);
      if (msg.selectedFieldKey !== undefined) setSelectedFieldKey(msg.selectedFieldKey);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "jp-form-preview:ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Sync visual selection ring onto the active field in the rendered DOM
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    for (const el of root.querySelectorAll(".jp-fpv-selected")) {
      el.classList.remove("jp-fpv-selected");
    }
    if (!selectedFieldKey) return;
    const match =
      root.querySelector<HTMLElement>(
        `.wpcf7-form-control-wrap[data-name="${CSS.escape(selectedFieldKey)}"]`,
      ) ??
      root.querySelector<HTMLElement>(
        `.wpcf7-form-control-wrap[data-name="${CSS.escape(`custom:${selectedFieldKey}`)}"]`,
      );
    const fieldWrap = match?.closest<HTMLElement>(".field");
    if (fieldWrap) {
      fieldWrap.classList.add("jp-fpv-selected");
    }
  }, [selectedFieldKey, config, formId]);

  // Measure height so parent iframe expands smoothly as custom fields are added
  useEffect(() => {
    const report = () => {
      const root = rootRef.current;
      if (!root) return;
      const h = Math.max(520, Math.ceil(root.scrollHeight));
      window.parent.postMessage(
        { type: "jp-form-preview:height", height: h },
        window.location.origin,
      );
    };
    report();
    const ro = new ResizeObserver(report);
    if (rootRef.current) ro.observe(rootRef.current);
    const id = window.setTimeout(report, 80);
    return () => {
      ro.disconnect();
      window.clearTimeout(id);
    };
  }, [formId, config]);

  // Click any field in the live form to jump to its properties in the right inspector
  const handleClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element | null;
    if (target?.closest("a")) e.preventDefault();
    const fieldEl = target?.closest<HTMLElement>(".field");
    const wrap = fieldEl?.querySelector<HTMLElement>(".wpcf7-form-control-wrap[data-name]");
    const rawName = wrap?.dataset.name;
    if (rawName) {
      const key = rawName.startsWith("custom:") ? rawName.slice(7) : rawName;
      if (key && key !== "resume") {
        window.parent.postMessage(
          { type: "jp-form-preview:select-field", key },
          window.location.origin,
        );
      }
    }
  };

  // Prevent real API submissions while keeping inputs/dropdowns/multi-select interactive
  const handleSubmitCapture = (e: FormEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setSubmitNote(true);
    window.setTimeout(() => setSubmitNote(false), 2600);
  };

  const kind = getVisualKind(formId);
  const placement = WEBSITE_FORMS_REGISTRY.find((f) => f.id === formId);

  return (
    <PopupProvider>
      <div
        ref={rootRef}
        className={`jp-fpv-root jp-fpv-root--${kind}`}
        onClickCapture={handleClickCapture}
        onSubmitCapture={handleSubmitCapture}
      >
        {submitNote && (
          <div className="jp-fpv-toast" role="status">
            Preview mode — form submission is disabled here. Test inputs and dropdowns freely.
          </div>
        )}

        {kind === "main-cta" && (
          <section className="buildTogetherSec">
            <div className="container">
              <div className="jp-contact-grid">
                <div className="buildTogetherInfo jp-contact-info">
                  <div className="jp-contact-copy">
                    <h3>
                      Partner With Us For
                      <br />
                      Your Next Big Move
                    </h3>
                    <p>
                      We believe in turning ideas into reality and we&rsquo;re ready to join your
                      journey. Reach out to us and let&rsquo;s start discussing your project.
                    </p>
                  </div>
                  <div className="jp-contact-insignia">
                    {/* eslint-disable-next-line @next/next/no-img-element -- static brand emblem */}
                    <img src="/assets/images/form-logo.png" alt="" />
                  </div>
                </div>
                <div className="botForm jp-contact-formwrap">
                  <ContactForm
                    key={formId}
                    layout="block"
                    submitLabel={config.submitLabel || "Send Request"}
                    overrideConfig={config}
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {kind === "contact-page" && (
          <section className="formSec contactform">
            <div className="container">
              <div className="row">
                <div className="col-sm-5">
                  <div className="formInfo">
                    <h2>Get in Touch</h2>
                    <p>
                      Share your project goals, technical challenges, or partnership enquiries and
                      our team will respond promptly.
                    </p>
                    <h5>Headquarters</h5>
                    <h6>
                      {/* eslint-disable-next-line @next/next/no-img-element -- tiny icon */}
                      <img src="/assets/images/location.png" alt="" /> Jami Partners
                      <span className="deskAdd">Global Delivery &amp; Engineering Center</span>
                      <span className="mobAdd">Global Delivery &amp; Engineering Center</span>
                    </h6>
                  </div>
                </div>
                <div className="col-sm-7">
                  <div className="contactForm">
                    <ContactForm
                      key={formId}
                      layout="page"
                      submitLabel={config.submitLabel || "Send Message"}
                      overrideConfig={config}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {kind === "popup-contact" && (
          <div className="jp-fpv-popup-stage">
            <div className="generalPopupForm active jp-fpv-popup" aria-label={placement?.formName}>
              <div className="row">
                <div className="col-sm-6">
                  <h4>No Challenge Is Too Complex, No Vision Too Ambitious.</h4>
                </div>
                <div className="col-sm-6" />
                <ContactForm
                  key={formId}
                  layout="popup"
                  submitLabel={config.submitLabel || "Let's collaborate"}
                  overrideConfig={config}
                />
              </div>
            </div>
          </div>
        )}

        {kind === "partner" && (
          <div className="jp-fpv-popup-stage">
            <div className="generalPopupForm active jp-fpv-popup" aria-label={placement?.formName}>
              <PartnerForm key={formId} overrideConfig={config} />
            </div>
          </div>
        )}

        {kind === "careers" && (
          <div className="jp-fpv-popup-stage">
            <div className="generalPopupForm active jp-fpv-popup" aria-label={placement?.formName}>
              <div className="row">
                <div className="col-sm-8">
                  <h4>
                    We Are Excited That You <br />
                    Want to Join Our Team
                  </h4>
                </div>
              </div>
              <div className="row">
                <CareerForm key={formId} overrideConfig={config} />
              </div>
            </div>
          </div>
        )}
      </div>
    </PopupProvider>
  );
}
