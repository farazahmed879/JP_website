"use client";

import { WEBSITE_FORMS_REGISTRY, getDefaultFormConfig, type PublicFormConfig } from "@jp/schemas";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { CareerForm } from "@/components/forms/CareerForm";
import { ContactForm } from "@/components/forms/ContactForm";
import { PartnerForm } from "@/components/forms/PartnerForm";
import { PopupProvider } from "@/components/site/Popups";
import { Lines } from "@/components/ui/Lines";

export type FormPreviewPart = "heading" | "subheading" | "submit" | "insignia";

export type FormPreviewMessage = {
  type: "jp-form-preview:update";
  formId: string;
  config: PublicFormConfig;
  selectedFieldKey?: string | null;
  selectedPart?: FormPreviewPart | null;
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
 * Isolated live canvas inside `/admin/live-preview/form`: renders the exact actual website form
 * using real site CSS + exact legacy popup IDs (`#generalForm`, `#partnerForm`, `#JoinOurTeamForm`),
 * updates live on every edit, and supports clicking Top Heading, Fields, or Submit Button to jump
 * straight to their controls in the right Properties panel.
 */
export function FormPreviewFrame({ initialFormId }: { initialFormId: string }) {
  const [formId, setFormId] = useState(initialFormId);
  const [config, setConfig] = useState<PublicFormConfig>(() => toPublicDefault(initialFormId));
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);
  const [selectedPart, setSelectedPart] = useState<FormPreviewPart | null>(null);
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
      if (msg.selectedPart !== undefined) setSelectedPart(msg.selectedPart);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "jp-form-preview:ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Sync green visual highlight ring onto the active field, heading, subheading, or submit button
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    for (const el of root.querySelectorAll(".jp-fpv-selected")) {
      el.classList.remove("jp-fpv-selected");
    }

    if (selectedPart === "heading") {
      root
        .querySelector<HTMLElement>('[data-fpv-part="heading"]')
        ?.classList.add("jp-fpv-selected");
      return;
    }
    if (selectedPart === "subheading") {
      root
        .querySelector<HTMLElement>('[data-fpv-part="subheading"]')
        ?.classList.add("jp-fpv-selected");
      return;
    }
    if (selectedPart === "insignia") {
      root
        .querySelector<HTMLElement>('[data-fpv-part="insignia"]')
        ?.classList.add("jp-fpv-selected");
      return;
    }
    if (selectedPart === "submit") {
      root.querySelector<HTMLElement>(".submit")?.classList.add("jp-fpv-selected");
      return;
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
  }, [selectedFieldKey, selectedPart, config, formId]);

  // Measure real rendered height so parent iframe grows seamlessly
  useEffect(() => {
    const report = () => {
      const root = rootRef.current;
      if (!root) return;
      const h = Math.max(540, Math.ceil(root.scrollHeight));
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

  // Click Top Heading, Subheading, Submit Button, or any Field to jump to its right-panel control
  const handleClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element | null;
    if (target?.closest("a")) e.preventDefault();

    const partEl = target?.closest<HTMLElement>("[data-fpv-part]");
    const part = partEl?.dataset.fpvPart;
    if (part === "heading" || part === "subheading" || part === "insignia") {
      window.parent.postMessage(
        { type: "jp-form-preview:select-part", part },
        window.location.origin,
      );
      return;
    }

    if (target?.closest(".submit")) {
      window.parent.postMessage(
        { type: "jp-form-preview:select-part", part: "submit" },
        window.location.origin,
      );
      return;
    }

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
    window.parent.postMessage(
      { type: "jp-form-preview:select-part", part: "submit" },
      window.location.origin,
    );
    setSubmitNote(true);
    window.setTimeout(() => setSubmitNote(false), 2600);
  };

  const kind = getVisualKind(formId);
  const placement = WEBSITE_FORMS_REGISTRY.find((f) => f.id === formId);
  const defaults = getDefaultFormConfig(formId);
  const headingText = config.heading ?? defaults.heading ?? "";
  const subheadingText = config.subheading ?? defaults.subheading ?? "";
  const insigniaSrc = config.insigniaUrl || defaults.insigniaUrl || "/assets/images/form-logo.png";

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
            Preview mode — form submission is disabled here. Edit button text on the right panel.
          </div>
        )}

        {kind === "main-cta" && (
          <section className="buildTogetherSec">
            <div className="container">
              <div className="jp-contact-grid">
                <div className="buildTogetherInfo jp-contact-info">
                  <div className="jp-contact-copy">
                    <h3 data-fpv-part="heading">
                      <Lines text={headingText} />
                    </h3>
                    <p data-fpv-part="subheading">{subheadingText}</p>
                  </div>
                  <div className="jp-contact-insignia" data-fpv-part="insignia">
                    {/* eslint-disable-next-line @next/next/no-img-element -- editable brand insignia */}
                    <img src={insigniaSrc} alt="" />
                  </div>
                </div>
                <div className="botForm jp-contact-formwrap">
                  <ContactForm
                    key={formId}
                    layout="block"
                    submitLabel={config.submitLabel || defaults.submitLabel || "Send Request"}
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
                    <h2 data-fpv-part="heading">
                      <Lines text={headingText} />
                    </h2>
                    <p data-fpv-part="subheading">{subheadingText}</p>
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
                      submitLabel={config.submitLabel || defaults.submitLabel || "Send Message"}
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
            <div
              id="generalForm"
              className="generalPopupForm active jp-fpv-popup"
              aria-label={placement?.formName}
            >
              <div className="row">
                <div className="col-sm-6" data-fpv-part="heading">
                  <h4>
                    <Lines text={headingText} />
                  </h4>
                </div>
                <div className="col-sm-6" />
                <ContactForm
                  key={formId}
                  layout="popup"
                  submitLabel={config.submitLabel || defaults.submitLabel || "Let's collaborate"}
                  overrideConfig={config}
                />
              </div>
            </div>
          </div>
        )}

        {kind === "partner" && (
          <div className="jp-fpv-popup-stage">
            <div
              id="partnerForm"
              className="generalPopupForm active jp-fpv-popup"
              aria-label={placement?.formName}
            >
              <PartnerForm key={formId} overrideConfig={config} />
            </div>
          </div>
        )}

        {kind === "careers" && (
          <div className="jp-fpv-popup-stage">
            <div
              id="JoinOurTeamForm"
              className="generalPopupForm active jp-fpv-popup"
              aria-label={placement?.formName}
            >
              <div className="row">
                <div className="col-sm-8" data-fpv-part="heading">
                  <h4>
                    <Lines text={headingText} />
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
