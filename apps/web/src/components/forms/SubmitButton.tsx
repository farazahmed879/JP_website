import { Icon } from "@/components/ui/Icon";

/** Submit row: CF7 put its (space-taking) spinner right after the button, before the arrow icon. */
export function SubmitButton({ label }: { label: string }) {
  return (
    <div className="col-sm-12">
      <div className="submit">
        <p>
          <span className="iconBtn">
            <input
              className="wpcf7-form-control wpcf7-submit has-spinner"
              type="submit"
              value={label}
            />
            <span className="wpcf7-spinner" aria-hidden="true" />
            <Icon name="arrow-right" />
          </span>
        </p>
      </div>
    </div>
  );
}
