"use client";

import type { ImageAsset } from "@jp/schemas";
import { useState } from "react";
import { isLucideSrc, lucideEntryFromSrc, LucideIconView } from "@/components/ui/LucideIcon";
import { cx } from "@/lib/cx";
import { MediaPicker, type MediaPickerTab } from "../MediaPicker";

export type ServiceIconPreset = {
  label: string;
  src: string;
  width: number;
  height: number;
};

/**
 * Curated set of crisp verified vector icons shipped with the Jami Partners site so editors can
 * swap Why Jami Partners pillar icons in one click (or upload/browse any custom icon via MediaPicker).
 */
export const SERVICE_ICON_PRESETS: readonly ServiceIconPreset[] = [
  {
    label: "Architecture",
    src: "/images/services/product-platform/why-1-architecture.svg",
    width: 40,
    height: 40,
  },
  {
    label: "Speed / Launch",
    src: "/images/services/product-platform/why-2-speed.svg",
    width: 29,
    height: 40,
  },
  {
    label: "Cross-Domain",
    src: "/images/services/product-platform/why-3-domain.svg",
    width: 39,
    height: 39,
  },
  {
    label: "Security",
    src: "/images/services/product-platform/why-4-security.svg",
    width: 33,
    height: 35,
  },
  {
    label: "User-Centric",
    src: "/images/services/product-platform/why-5-users.svg",
    width: 40,
    height: 40,
  },
  {
    label: "Ownership",
    src: "/images/services/product-platform/why-6-ownership.svg",
    width: 39,
    height: 39,
  },
  {
    label: "Discover",
    src: "/images/services/product-platform/step-1-discover.svg",
    width: 28,
    height: 28,
  },
  {
    label: "Engineer",
    src: "/images/services/product-platform/step-2-engineer.svg",
    width: 28,
    height: 25,
  },
  {
    label: "Deploy",
    src: "/images/services/product-platform/step-3-deploy.svg",
    width: 28,
    height: 25,
  },
  {
    label: "Software Dev",
    src: "/assets/images/bor-tab-icon1-color.svg",
    width: 46,
    height: 46,
  },
  {
    label: "Platforms",
    src: "/assets/images/bor-tab-icon2-color.svg",
    width: 46,
    height: 46,
  },
  {
    label: "Teams",
    src: "/assets/images/bor-tab-icon3-color.svg",
    width: 46,
    height: 46,
  },
  { label: "Productivity", src: "/assets/images/about/image-1.svg", width: 40, height: 40 },
  { label: "Effectiveness", src: "/assets/images/about/image-2.svg", width: 40, height: 40 },
  { label: "Innovation", src: "/assets/images/about/image-3.svg", width: 40, height: 40 },
  { label: "Growth", src: "/assets/images/about/image-4.svg", width: 40, height: 40 },
  { label: "Partnership", src: "/assets/images/about/image-5.svg", width: 40, height: 40 },
  { label: "Collaboration", src: "/assets/images/about/image-6.svg", width: 40, height: 40 },
  { label: "Performance", src: "/assets/images/about/image-7.svg", width: 40, height: 40 },
  { label: "Quality", src: "/assets/images/about/image-8.svg", width: 40, height: 40 },
  { label: "End User", src: "/assets/images/about/image-9.svg", width: 40, height: 40 },
];

export function ServiceIconPicker({
  value,
  disabled,
  onChange,
}: {
  value: ImageAsset | undefined;
  disabled?: boolean;
  onChange: (next: ImageAsset) => void;
}) {
  const [pickerTab, setPickerTab] = useState<MediaPickerTab | null>(null);
  const currentSrc = value?.src ?? "";
  const isLucide = isLucideSrc(currentSrc);
  const activeLucide = isLucide ? lucideEntryFromSrc(currentSrc) : undefined;

  return (
    <div className="adm-ri__iconpicker">
      <div className="adm-ri__ctrlhead">
        <span className="adm-ri__ctrllabel">Pillar Icon Library</span>
        <div className="adm-ri__iconacts">
          <button
            type="button"
            className="adm-ri__clearbtn"
            disabled={disabled}
            onClick={() => setPickerTab("lucide")}
            title="Browse Lucide React icon library"
          >
            Add from library
          </button>
          <button
            type="button"
            className="adm-ri__clearbtn"
            disabled={disabled}
            onClick={() => setPickerTab("library")}
            title="Upload or browse custom icons"
          >
            {currentSrc ? "Change icon…" : "Upload…"}
          </button>
        </div>
      </div>

      {isLucide && (
        <div className="adm-ri__lucide-active">
          <LucideIconView
            src={currentSrc}
            color={value?.iconColor || "#1e1e1e"}
            bgColor={value?.iconBgColor}
            size={28}
          />
          <div className="adm-ri__lucide-active-meta">
            <strong>{activeLucide?.label ?? "Library Icon"}</strong>
            <span>Lucide React library icon</span>
          </div>
          <button
            type="button"
            className="adm-ri__crumb-btn"
            disabled={disabled}
            onClick={() => setPickerTab("lucide")}
          >
            Swap
          </button>
        </div>
      )}

      <div className="adm-ri__icongrid" role="radiogroup" aria-label="Pillar icon presets">
        {SERVICE_ICON_PRESETS.map((preset) => {
          const active = currentSrc === preset.src;
          return (
            <button
              key={preset.src}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              className={cx("adm-ri__iconopt", active && "is-active")}
              title={preset.label}
              aria-label={preset.label}
              onClick={() =>
                onChange({
                  src: preset.src,
                  width: preset.width,
                  height: preset.height,
                  alt: value?.alt || `${preset.label} icon`,
                })
              }
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- local vector icon preview */}
              <img src={preset.src} alt="" />
            </button>
          );
        })}
      </div>

      <MediaPicker
        open={pickerTab !== null}
        kind="icon"
        replacing={Boolean(currentSrc)}
        initialTab={pickerTab ?? "library"}
        onClose={() => setPickerTab(null)}
        onPick={(picked) => {
          const pickedIsLucide = isLucideSrc(picked.src);
          const nextColor = pickedIsLucide
            ? (value?.iconColor ?? picked.iconColor ?? "#1e1e1e")
            : undefined;
          const nextBg = pickedIsLucide ? (value?.iconBgColor ?? picked.iconBgColor) : undefined;
          onChange({
            src: picked.src,
            width: picked.width,
            height: picked.height,
            ...(value?.alt || picked.alt ? { alt: value?.alt || picked.alt } : {}),
            ...(nextColor ? { iconColor: nextColor } : {}),
            ...(nextBg ? { iconBgColor: nextBg } : {}),
          });
          setPickerTab(null);
        }}
      />
    </div>
  );
}
