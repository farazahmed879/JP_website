import { CareerForm } from "@/components/forms/CareerForm";
import { ContactForm } from "@/components/forms/ContactForm";
import { PartnerForm } from "@/components/forms/PartnerForm";
import { FormPopup } from "@/components/site/Popups";

/** The three popup forms, present on every page (opened by .generalFormBtn etc.). */
export function FormPopups() {
  return (
    <>
      <FormPopup name="generalForm" label="Get in touch">
        <div className="row">
          <div className="col-sm-6">
            <h4>No challenge is too complex, no vision too ambitious.</h4>
          </div>
          <div className="col-sm-6"></div>
          <ContactForm layout="popup" submitLabel="Let's collaborate" />
        </div>
      </FormPopup>

      <FormPopup name="partnerForm" label="Become a partner">
        <PartnerForm />
      </FormPopup>

      <FormPopup name="JoinOurTeamForm" label="Join our team">
        <div className="row">
          <div className="col-sm-8">
            <h4>
              We are Excited that you <br />
              want to join our team
            </h4>
          </div>
        </div>
        <div className="row">
          <CareerForm />
        </div>
      </FormPopup>
    </>
  );
}
