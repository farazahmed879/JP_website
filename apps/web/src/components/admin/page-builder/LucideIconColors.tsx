"use client";

import { LucideIconView } from "@/components/ui/LucideIcon";
import { FigmaColorControl } from "./FigmaColorControl";

const DEFAULT_OUTLINE = "#1e1e1e";

/**
 * Figma-style color controls for Lucide React library icons: lets editors adjust the icon's
 * outline (stroke) color and container background color using Library + Custom color tabs.
 */
export function LucideIconColors({
  src,
  iconColor,
  iconBgColor,
  pageColors = [],
  disabled = false,
  onChange,
}: {
  src: string;
  iconColor?: string;
  iconBgColor?: string;
  pageColors?: readonly string[];
  disabled?: boolean;
  onChange: (next: { iconColor?: string; iconBgColor?: string }, coalesce?: boolean) => void;
}) {
  const effectiveOutline = iconColor || DEFAULT_OUTLINE;
  const hasCustom =
    (Boolean(iconColor) && iconColor!.toLowerCase() !== DEFAULT_OUTLINE) || Boolean(iconBgColor);

  return (
    <div className="adm-lucide-colors">
      <div className="adm-lucide-colors__head">
        <span className="adm-lucide-colors__title">
          <LucideIconView
            src={src}
            color={effectiveOutline}
            bgColor={iconBgColor}
            size={22}
            className="adm-lucide-colors__mini"
          />
          <span>Icon Colors</span>
        </span>
        {hasCustom && (
          <button
            type="button"
            className="adm-ri__clearbtn"
            disabled={disabled}
            onClick={() => onChange({ iconColor: DEFAULT_OUTLINE, iconBgColor: undefined })}
            title="Reset outline and background colors to default"
          >
            Reset
          </button>
        )}
      </div>

      <FigmaColorControl
        label="Outline Color"
        value={effectiveOutline}
        pageColors={pageColors}
        disabled={disabled}
        onChange={(next, coalesce) =>
          onChange({ iconColor: next || DEFAULT_OUTLINE, iconBgColor }, coalesce)
        }
      />

      <FigmaColorControl
        label="Background Color"
        value={iconBgColor ?? ""}
        allowTransparent
        pageColors={pageColors}
        disabled={disabled}
        onChange={(next, coalesce) => onChange({ iconColor, iconBgColor: next }, coalesce)}
      />
    </div>
  );
}
