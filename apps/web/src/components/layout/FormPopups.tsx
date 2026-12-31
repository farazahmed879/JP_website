"use client";

import { resolveFormIdByName } from "@jp/schemas";
import { CareerForm } from "@/components/forms/CareerForm";
import { ContactForm } from "@/components/forms/ContactForm";
import { PartnerForm } from "@/components/forms/PartnerForm";
import { useFormConfig } from "@/components/forms/useFormConfig";
import { FormPopup, usePopups } from "@/components/site/Popups";
import { Lines } from "@/components/ui/Lines";

function GeneralPopupBody() {
  const { formSource } = usePopups();
  const formId = resolveFormIdByName(formSource?.formName, "header-get-in-touch");
  const config = useFormConfig(formId);

  return (
    <div className="row">
      <div className="col-sm-6">
        <h4>
          <Lines text={config.heading || "No Challenge Is Too Complex, No Vision Too Ambitious."} />
        </h4>
      </div>
      <div className="col-sm-6"></div>
      <ContactForm layout="popup" submitLabel={config.submitLabel || "Let's collaborate"} />
    </div>
  );
}

function CareerPopupBody() {
  const { formSource } = usePopups();
  const formId = resolveFormIdByName(formSource?.formName, "home-join-team");
  const config = useFormConfig(formId);

  return (
    <>
      <div className="row">
        <div className="col-sm-8">
          <h4>
            <Lines text={config.heading || "We Are Excited That You\nWant to Join Our Team"} />
          </h4>
        </div>
      </div>
      <div className="row">
        <CareerForm />
      </div>
    </>
  );
}

/** The three popup forms, present on every page (opened by .generalFormBtn etc.). */
export function FormPopups() {
  return (
    <>
      <FormPopup name="generalForm" label="Get in touch">
        <GeneralPopupBody />
      </FormPopup>

      <FormPopup name="partnerForm" label="Become a partner">
        <PartnerForm />
      </FormPopup>

      <FormPopup name="JoinOurTeamForm" label="Join our team">
        <CareerPopupBody />
      </FormPopup>
    </>
  );
}
