"use client";

import type {
  CustomBlockItem,
  CustomButtonAction,
  CustomButtonHoverEffect,
  CustomButtonIcon,
  CustomButtonSize,
  CustomButtonStyle,
  CustomListStyle,
  CustomShadow,
  CustomTabAlign,
  CustomTabStyle,
  CustomTextLevel,
} from "@jp/schemas";
import { useState } from "react";
import { isLucideSrc } from "@/components/ui/LucideIcon";
import { cx } from "@/lib/cx";
import { ImageThumb } from "../ImageThumb";
import { MediaPicker } from "../MediaPicker";
import { Button } from "../ui";
import { makeComponentId } from "./componentCatalog";
import { FigmaColorControl } from "./FigmaColorControl";
import { ImageFrameControl } from "./ImageFrameControl";
import { LucideIconColors } from "./LucideIconColors";

const SHADOW_OPTIONS: readonly { value: CustomShadow; label: string }[] = [
  { value: "none", label: "None" },
  { value: "sm", label: "SM" },
  { value: "md", label: "MD" },
  { value: "lg", label: "LG" },
  { value: "xl", label: "XL" },
];

const TEXT_LEVELS: readonly { value: CustomTextLevel; label: string }[] = [
  { value: "h1", label: "H1" },
  { value: "h2", label: "H2" },
  { value: "h3", label: "H3" },
  { value: "body1", label: "B1" },
  { value: "body2", label: "B2" },
];

const LIST_STYLES: readonly { value: CustomListStyle; label: string }[] = [
  { value: "bullet", label: "Bullets" },
  { value: "number", label: "Numbers" },
  { value: "check", label: "Checkmarks" },
];

const BUTTON_STYLES: readonly { value: CustomButtonStyle; label: string }[] = [
  { value: "primary", label: "Primary" },
  { value: "solid", label: "Dark" },
  { value: "outline", label: "Outline" },
  { value: "ghost", label: "Soft" },
];

const BUTTON_SIZES: readonly { value: CustomButtonSize; label: string }[] = [
  { value: "sm", label: "SM" },
  { value: "md", label: "MD" },
  { value: "lg", label: "LG" },
];

const BUTTON_ICONS: readonly { value: CustomButtonIcon; label: string }[] = [
  { value: "none", label: "No icon" },
  { value: "chevron-right", label: "Chevron ›" },
  { value: "arrow-right", label: "Arrow →" },
  { value: "download", label: "Download ↓" },
  { value: "external", label: "External ↗" },
  { value: "mail", label: "Email ✉" },
  { value: "phone", label: "Phone ☎" },
  { value: "plus", label: "Plus +" },
  { value: "check", label: "Check ✓" },
];

const BUTTON_ACTIONS: readonly { value: CustomButtonAction; label: string }[] = [
  { value: "page", label: "Navigate to Page" },
  { value: "popup", label: "Open Form Popup" },
  { value: "pdf", label: "Open PDF (New Tab)" },
  { value: "external", label: "External Website (New Tab)" },
  { value: "email", label: "Open Email Editor (mailto:)" },
  { value: "phone", label: "Phone Call (tel:)" },
  { value: "anchor", label: "Jump to Section (#id)" },
];

const HOVER_EFFECTS: readonly { value: CustomButtonHoverEffect; label: string }[] = [
  { value: "none", label: "None" },
  { value: "lift", label: "Lift" },
  { value: "scale", label: "Scale" },
  { value: "glow", label: "Glow" },
];

const TAB_STYLES: readonly { value: CustomTabStyle; label: string }[] = [
  { value: "pill", label: "Pill" },
  { value: "underline", label: "Underline" },
  { value: "boxed", label: "Boxed" },
];

const TAB_ALIGNS: readonly { value: CustomTabAlign; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "stretch", label: "Stretch" },
];

export function CustomItemInspector({
  item,
  pageColors,
  disabled,
  onChange,
}: {
  item: CustomBlockItem;
  pageColors: readonly string[];
  disabled: boolean;
  onChange: (next: CustomBlockItem, coalesce?: boolean) => void;
}) {
  const [mediaOpen, setMediaOpen] = useState(false);

  switch (item.kind) {
    case "text":
      return (
        <section className="adm-ri__card" aria-label="Text properties">
          <div className="adm-ri__cardhead">
            <span className="adm-ri__cardtitle">Text Properties</span>
          </div>
          <div className="adm-ri__cardbody">
            <div className="adm-ri__ctrl">
              <div className="adm-ri__ctrlhead">
                <span className="adm-ri__ctrllabel">Text Style</span>
              </div>
              <div className="adm-ri__segrow adm-ri__segrow--5">
                {TEXT_LEVELS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={cx("adm-ri__segbtn", item.level === opt.value && "is-active")}
                    onClick={() => onChange({ ...item, level: opt.value })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="adm-field">
              <label>Content</label>
              <textarea
                className="adm-input"
                rows={item.level === "body1" || item.level === "body2" ? 4 : 2}
                value={item.text}
                onChange={(e) => onChange({ ...item, text: e.target.value }, true)}
              />
            </div>
          </div>
        </section>
      );

    case "list":
      return (
        <section className="adm-ri__card" aria-label="List properties">
          <div className="adm-ri__cardhead">
            <span className="adm-ri__cardtitle">List Properties</span>
          </div>
          <div className="adm-ri__cardbody">
            <div className="adm-ri__ctrl">
              <div className="adm-ri__ctrlhead">
                <span className="adm-ri__ctrllabel">Marker Style</span>
              </div>
              <div className="adm-ri__segrow adm-ri__segrow--3">
                {LIST_STYLES.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={cx("adm-ri__segbtn", item.style === opt.value && "is-active")}
                    onClick={() => onChange({ ...item, style: opt.value })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="adm-ci__stack">
              {item.items.map((line, i) => (
                <div key={i} className="adm-ci__row">
                  <input
                    className="adm-input"
                    value={line}
                    onChange={(e) => {
                      const next = item.items.map((v, idx) => (idx === i ? e.target.value : v));
                      onChange({ ...item, items: next }, true);
                    }}
                  />
                  <button
                    type="button"
                    className="adm-ci__del"
                    aria-label="Remove list item"
                    onClick={() =>
                      onChange({ ...item, items: item.items.filter((_, idx) => idx !== i) })
                    }
                  >
                    ✕
                  </button>
                </div>
              ))}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onChange({ ...item, items: [...item.items, "New list item"] })}
              >
                + Add list item
              </Button>
            </div>
          </div>
        </section>
      );

    case "image":
      return (
        <>
          <section className="adm-ri__card" aria-label="Image properties">
            <div className="adm-ri__cardhead">
              <span className="adm-ri__cardtitle">Image &amp; Figma Layout</span>
            </div>
            <div className="adm-ri__cardbody">
              <div className="adm-ri__ogbox">
                <div className="adm-ri__ogthumb">
                  <ImageThumb
                    src={item.image.src}
                    title={item.alt || "Image"}
                    iconColor={item.image.iconColor}
                    iconBgColor={item.image.iconBgColor}
                  />
                </div>
                <Button size="sm" onClick={() => setMediaOpen(true)}>
                  {isLucideSrc(item.image.src)
                    ? "Change icon…"
                    : item.image.src
                      ? "Change image…"
                      : "Choose image…"}
                </Button>
              </div>

              {isLucideSrc(item.image.src) && (
                <LucideIconColors
                  src={item.image.src}
                  iconColor={item.image.iconColor}
                  iconBgColor={item.image.iconBgColor}
                  pageColors={pageColors}
                  disabled={disabled}
                  onChange={({ iconColor, iconBgColor }, coalesce) => {
                    const { iconColor: _c, iconBgColor: _b, ...rest } = item.image;
                    onChange(
                      {
                        ...item,
                        image: {
                          ...rest,
                          ...(iconColor ? { iconColor } : {}),
                          ...(iconBgColor ? { iconBgColor } : {}),
                        },
                      },
                      coalesce,
                    );
                  }}
                />
              )}

              <div className="adm-field">
                <label>Alt Text</label>
                <input
                  className="adm-input"
                  value={item.alt ?? ""}
                  onChange={(e) => onChange({ ...item, alt: e.target.value }, true)}
                  placeholder="Describe this image…"
                />
              </div>

              <div className="adm-field">
                <label>Caption (optional)</label>
                <input
                  className="adm-input"
                  value={item.caption ?? ""}
                  onChange={(e) =>
                    onChange({ ...item, caption: e.target.value || undefined }, true)
                  }
                  placeholder="Optional caption below image"
                />
              </div>

              {/* Width: Fill | Fixed | Hug */}
              <div className="adm-ri__ctrl">
                <div className="adm-ri__ctrlhead">
                  <span className="adm-ri__ctrllabel">Width Sizing</span>
                </div>
                <div className="adm-ri__segrow adm-ri__segrow--3">
                  {(
                    [
                      { value: "fill", label: "Fill" },
                      { value: "fixed", label: "Fixed" },
                      { value: "hug", label: "Hug" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={cx("adm-ri__segbtn", item.widthMode === opt.value && "is-active")}
                      onClick={() =>
                        onChange({
                          ...item,
                          widthMode: opt.value,
                          widthPx: opt.value === "fixed" ? (item.widthPx ?? 640) : item.widthPx,
                        })
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {item.widthMode === "fixed" && (
                  <div className="adm-ri__numbox">
                    <input
                      type="number"
                      min={24}
                      max={2400}
                      value={item.widthPx ?? 640}
                      onChange={(e) =>
                        onChange(
                          { ...item, widthPx: Math.max(24, Number(e.target.value) || 24) },
                          true,
                        )
                      }
                    />
                    <em>px</em>
                  </div>
                )}
              </div>

              {/* Height: Hug | Fixed */}
              <div className="adm-ri__ctrl">
                <div className="adm-ri__ctrlhead">
                  <span className="adm-ri__ctrllabel">Height Sizing</span>
                </div>
                <div className="adm-ri__segrow adm-ri__segrow--2">
                  {(
                    [
                      { value: "hug", label: "Hug (Auto)" },
                      { value: "fixed", label: "Fixed" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={cx("adm-ri__segbtn", item.heightMode === opt.value && "is-active")}
                      onClick={() =>
                        onChange({
                          ...item,
                          heightMode: opt.value,
                          heightPx: opt.value === "fixed" ? (item.heightPx ?? 360) : item.heightPx,
                        })
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {item.heightMode === "fixed" && (
                  <div className="adm-ri__numbox">
                    <input
                      type="number"
                      min={24}
                      max={2000}
                      value={item.heightPx ?? 360}
                      onChange={(e) =>
                        onChange(
                          { ...item, heightPx: Math.max(24, Number(e.target.value) || 24) },
                          true,
                        )
                      }
                    />
                    <em>px</em>
                  </div>
                )}
              </div>

              {/* Object Fit */}
              <div className="adm-ri__ctrl">
                <div className="adm-ri__ctrlhead">
                  <span className="adm-ri__ctrllabel">Image Fit</span>
                </div>
                <div className="adm-ri__segrow adm-ri__segrow--3">
                  {(["cover", "contain", "fill"] as const).map((fit) => (
                    <button
                      key={fit}
                      type="button"
                      className={cx("adm-ri__segbtn", item.objectFit === fit && "is-active")}
                      onClick={() => onChange({ ...item, objectFit: fit })}
                    >
                      {fit.charAt(0).toUpperCase() + fit.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scale & Position within Frame */}
              <ImageFrameControl
                value={{
                  imageScale: item.imageScale,
                  imagePosX: item.imagePosX,
                  imagePosY: item.imagePosY,
                }}
                previewSrc={item.image.src}
                imageFit={item.objectFit}
                disabled={disabled}
                onChange={(nextFrame, coalesce) => onChange({ ...item, ...nextFrame }, coalesce)}
              />

              {/* Corner Radius & Opacity */}
              <div className="adm-ri__numgrid">
                <div className="adm-ri__num">
                  <span>Radius</span>
                  <div className="adm-ri__numbox">
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={item.radiusPx ?? 0}
                      onChange={(e) =>
                        onChange(
                          { ...item, radiusPx: Math.max(0, Number(e.target.value) || 0) },
                          true,
                        )
                      }
                    />
                    <em>px</em>
                  </div>
                </div>
                <div className="adm-ri__num">
                  <span>Opacity</span>
                  <div className="adm-ri__numbox">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={item.opacity ?? 100}
                      onChange={(e) =>
                        onChange(
                          {
                            ...item,
                            opacity: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                          },
                          true,
                        )
                      }
                    />
                    <em>%</em>
                  </div>
                </div>
              </div>

              {/* Drop Shadow */}
              <div className="adm-ri__ctrl">
                <div className="adm-ri__ctrlhead">
                  <span className="adm-ri__ctrllabel">Drop Shadow</span>
                </div>
                <div className="adm-ri__segrow adm-ri__segrow--5">
                  {SHADOW_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={cx("adm-ri__segbtn", item.shadow === opt.value && "is-active")}
                      onClick={() => onChange({ ...item, shadow: opt.value })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Stroke / Border */}
              <div className="adm-ri__num">
                <span>Stroke Width</span>
                <div className="adm-ri__numbox">
                  <input
                    type="number"
                    min={0}
                    max={12}
                    value={item.borderWidth ?? 0}
                    onChange={(e) =>
                      onChange(
                        {
                          ...item,
                          borderWidth: Math.min(12, Math.max(0, Number(e.target.value) || 0)),
                        },
                        true,
                      )
                    }
                  />
                  <em>px</em>
                </div>
              </div>

              {(item.borderWidth ?? 0) > 0 && (
                <FigmaColorControl
                  label="Stroke Color"
                  value={item.borderColor ?? ""}
                  pageColors={pageColors}
                  disabled={disabled}
                  onChange={(borderColor, c) => onChange({ ...item, borderColor }, c)}
                />
              )}
            </div>
          </section>

          <MediaPicker
            open={mediaOpen}
            kind={isLucideSrc(item.image.src) ? "icon" : "image"}
            replacing={Boolean(item.image.src)}
            onClose={() => setMediaOpen(false)}
            onPick={(img) => {
              const pickedIsLucide = isLucideSrc(img.src);
              const nextColor = pickedIsLucide
                ? (item.image.iconColor ?? img.iconColor ?? "#1e1e1e")
                : undefined;
              const nextBg = pickedIsLucide
                ? (item.image.iconBgColor ?? img.iconBgColor)
                : undefined;
              onChange({
                ...item,
                image: {
                  src: img.src,
                  width: img.width,
                  height: img.height,
                  ...(img.alt ? { alt: img.alt } : {}),
                  ...(nextColor ? { iconColor: nextColor } : {}),
                  ...(nextBg ? { iconBgColor: nextBg } : {}),
                },
                alt: item.alt || img.alt || "",
              });
              setMediaOpen(false);
            }}
          />
        </>
      );

    case "button":
      return (
        <>
          <section className="adm-ri__card" aria-label="Button properties">
            <div className="adm-ri__cardhead">
              <span className="adm-ri__cardtitle">Button &amp; Icon</span>
            </div>
            <div className="adm-ri__cardbody">
              <div className="adm-field">
                <label>Button Label</label>
                <input
                  className="adm-input"
                  value={item.label}
                  onChange={(e) => onChange({ ...item, label: e.target.value }, true)}
                />
              </div>

              <div className="adm-ri__ctrl">
                <div className="adm-ri__ctrlhead">
                  <span className="adm-ri__ctrllabel">Style</span>
                </div>
                <div className="adm-ri__segrow adm-ri__segrow--4">
                  {BUTTON_STYLES.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={cx("adm-ri__segbtn", item.style === opt.value && "is-active")}
                      onClick={() => onChange({ ...item, style: opt.value })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="adm-ri__ctrl">
                <div className="adm-ri__ctrlhead">
                  <span className="adm-ri__ctrllabel">Size</span>
                </div>
                <div className="adm-ri__segrow adm-ri__segrow--3">
                  {BUTTON_SIZES.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={cx("adm-ri__segbtn", item.size === opt.value && "is-active")}
                      onClick={() => onChange({ ...item, size: opt.value })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="adm-field">
                <label>Icon</label>
                <select
                  className="adm-input"
                  value={item.icon}
                  onChange={(e) => onChange({ ...item, icon: e.target.value as CustomButtonIcon })}
                >
                  {BUTTON_ICONS.map((ic) => (
                    <option key={ic.value} value={ic.value}>
                      {ic.label}
                    </option>
                  ))}
                </select>
              </div>

              {item.icon !== "none" && (
                <div className="adm-ri__ctrl">
                  <div className="adm-ri__ctrlhead">
                    <span className="adm-ri__ctrllabel">Icon Position</span>
                  </div>
                  <div className="adm-ri__segrow adm-ri__segrow--2">
                    {(["left", "right"] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        className={cx("adm-ri__segbtn", item.iconPosition === pos && "is-active")}
                        onClick={() => onChange({ ...item, iconPosition: pos })}
                      >
                        {pos === "left" ? "Left" : "Right"}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="adm-ri__card" aria-label="Button link and action">
            <div className="adm-ri__cardhead">
              <span className="adm-ri__cardtitle">Link &amp; Action</span>
            </div>
            <div className="adm-ri__cardbody">
              <div className="adm-field">
                <label>On Click Action</label>
                <select
                  className="adm-input"
                  value={item.action}
                  onChange={(e) =>
                    onChange({ ...item, action: e.target.value as CustomButtonAction })
                  }
                >
                  {BUTTON_ACTIONS.map((act) => (
                    <option key={act.value} value={act.value}>
                      {act.label}
                    </option>
                  ))}
                </select>
              </div>

              {item.action === "popup" && (
                <div className="adm-field">
                  <label>Form Popup</label>
                  <select
                    className="adm-input"
                    value={item.popupForm ?? "general"}
                    onChange={(e) =>
                      onChange({
                        ...item,
                        popupForm: e.target.value as "general" | "partner" | "career",
                      })
                    }
                  >
                    <option value="general">Contact / General Enquiry Form</option>
                    <option value="partner">Become a Partner Form</option>
                    <option value="career">Join Our Team (Careers) Form</option>
                  </select>
                </div>
              )}

              {item.action === "page" && (
                <>
                  <div className="adm-field">
                    <label>Page Path</label>
                    <input
                      className="adm-input"
                      value={item.href ?? ""}
                      onChange={(e) => onChange({ ...item, href: e.target.value }, true)}
                      placeholder="/services"
                    />
                  </div>
                  <label className="adm-check adm-ri__hideon">
                    <input
                      type="checkbox"
                      checked={Boolean(item.openInNewTab)}
                      onChange={(e) => onChange({ ...item, openInNewTab: e.target.checked })}
                    />{" "}
                    Open in new tab
                  </label>
                </>
              )}

              {item.action === "pdf" && (
                <div className="adm-field">
                  <label>PDF URL (opens in new tab)</label>
                  <input
                    className="adm-input"
                    value={item.href ?? ""}
                    onChange={(e) => onChange({ ...item, href: e.target.value }, true)}
                    placeholder="/uploads/brochure.pdf or https://…"
                  />
                </div>
              )}

              {item.action === "external" && (
                <div className="adm-field">
                  <label>Website URL (opens in new tab)</label>
                  <input
                    className="adm-input"
                    value={item.href ?? ""}
                    onChange={(e) => onChange({ ...item, href: e.target.value }, true)}
                    placeholder="https://example.com"
                  />
                </div>
              )}

              {item.action === "email" && (
                <>
                  <div className="adm-field">
                    <label>Email Address</label>
                    <input
                      className="adm-input"
                      value={item.href ?? ""}
                      onChange={(e) => onChange({ ...item, href: e.target.value }, true)}
                      placeholder="hello@jamipartners.com"
                    />
                  </div>
                  <div className="adm-field">
                    <label>Email Subject (optional)</label>
                    <input
                      className="adm-input"
                      value={item.emailSubject ?? ""}
                      onChange={(e) =>
                        onChange({ ...item, emailSubject: e.target.value || undefined }, true)
                      }
                      placeholder="Project Inquiry"
                    />
                  </div>
                </>
              )}

              {item.action === "phone" && (
                <div className="adm-field">
                  <label>Phone Number</label>
                  <input
                    className="adm-input"
                    value={item.href ?? ""}
                    onChange={(e) => onChange({ ...item, href: e.target.value }, true)}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
              )}

              {item.action === "anchor" && (
                <div className="adm-field">
                  <label>Section Anchor ID</label>
                  <input
                    className="adm-input"
                    value={item.href ?? ""}
                    onChange={(e) => onChange({ ...item, href: e.target.value }, true)}
                    placeholder="#contact"
                  />
                </div>
              )}
            </div>
          </section>

          <section className="adm-ri__card" aria-label="Button hover state">
            <div className="adm-ri__cardhead">
              <span className="adm-ri__cardtitle">Hover State</span>
            </div>
            <div className="adm-ri__cardbody">
              <div className="adm-ri__ctrl">
                <div className="adm-ri__ctrlhead">
                  <span className="adm-ri__ctrllabel">Hover Motion</span>
                </div>
                <div className="adm-ri__segrow adm-ri__segrow--4">
                  {HOVER_EFFECTS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={cx(
                        "adm-ri__segbtn",
                        item.hoverEffect === opt.value && "is-active",
                      )}
                      onClick={() => onChange({ ...item, hoverEffect: opt.value })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <FigmaColorControl
                label="Hover Background"
                value={item.hoverBgColor ?? ""}
                allowTransparent
                pageColors={pageColors}
                disabled={disabled}
                onChange={(hoverBgColor, c) => onChange({ ...item, hoverBgColor }, c)}
              />
              <FigmaColorControl
                label="Hover Text Color"
                value={item.hoverTextColor ?? ""}
                pageColors={pageColors}
                disabled={disabled}
                onChange={(hoverTextColor, c) => onChange({ ...item, hoverTextColor }, c)}
              />
              <FigmaColorControl
                label="Hover Border Color"
                value={item.hoverBorderColor ?? ""}
                allowTransparent
                pageColors={pageColors}
                disabled={disabled}
                onChange={(hoverBorderColor, c) => onChange({ ...item, hoverBorderColor }, c)}
              />
            </div>
          </section>
        </>
      );

    case "tabs":
      return (
        <section className="adm-ri__card" aria-label="Tabs properties">
          <div className="adm-ri__cardhead">
            <span className="adm-ri__cardtitle">Tabs Properties</span>
          </div>
          <div className="adm-ri__cardbody">
            <div className="adm-ri__ctrl">
              <div className="adm-ri__ctrlhead">
                <span className="adm-ri__ctrllabel">Tab Style</span>
              </div>
              <div className="adm-ri__segrow adm-ri__segrow--3">
                {TAB_STYLES.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={cx("adm-ri__segbtn", item.tabStyle === opt.value && "is-active")}
                    onClick={() => onChange({ ...item, tabStyle: opt.value })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="adm-ri__ctrl">
              <div className="adm-ri__ctrlhead">
                <span className="adm-ri__ctrllabel">Alignment</span>
              </div>
              <div className="adm-ri__segrow adm-ri__segrow--3">
                {TAB_ALIGNS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={cx("adm-ri__segbtn", item.tabAlign === opt.value && "is-active")}
                    onClick={() => onChange({ ...item, tabAlign: opt.value })}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <FigmaColorControl
              label="Active Accent Color"
              value={item.accentColor ?? ""}
              pageColors={pageColors}
              disabled={disabled}
              onChange={(accentColor, c) => onChange({ ...item, accentColor }, c)}
            />

            <div className="adm-ci__stack">
              {item.tabs.map((tab, i) => (
                <div key={tab.id} className="adm-ci__subcard">
                  <div className="adm-ci__subhead">
                    <strong>Tab {i + 1}</strong>
                    <button
                      type="button"
                      className="adm-ci__del"
                      disabled={item.tabs.length <= 1}
                      onClick={() =>
                        onChange({ ...item, tabs: item.tabs.filter((_, idx) => idx !== i) })
                      }
                    >
                      ✕
                    </button>
                  </div>
                  <input
                    className="adm-input"
                    value={tab.label}
                    placeholder="Tab label"
                    onChange={(e) =>
                      onChange(
                        {
                          ...item,
                          tabs: item.tabs.map((t, idx) =>
                            idx === i ? { ...t, label: e.target.value } : t,
                          ),
                        },
                        true,
                      )
                    }
                  />
                  <input
                    className="adm-input"
                    value={tab.heading}
                    placeholder="Panel heading"
                    onChange={(e) =>
                      onChange(
                        {
                          ...item,
                          tabs: item.tabs.map((t, idx) =>
                            idx === i ? { ...t, heading: e.target.value } : t,
                          ),
                        },
                        true,
                      )
                    }
                  />
                  <textarea
                    className="adm-input"
                    rows={3}
                    value={tab.body}
                    placeholder="Panel content"
                    onChange={(e) =>
                      onChange(
                        {
                          ...item,
                          tabs: item.tabs.map((t, idx) =>
                            idx === i ? { ...t, body: e.target.value } : t,
                          ),
                        },
                        true,
                      )
                    }
                  />
                </div>
              ))}
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  onChange({
                    ...item,
                    tabs: [
                      ...item.tabs,
                      {
                        id: makeComponentId("tab"),
                        label: `Tab ${item.tabs.length + 1}`,
                        heading: `Tab ${item.tabs.length + 1} Heading`,
                        body: "Describe this capability or offering.",
                      },
                    ],
                  })
                }
              >
                + Add Tab
              </Button>
            </div>
          </div>
        </section>
      );

    case "accordion":
      return (
        <section className="adm-ri__card" aria-label="Accordion properties">
          <div className="adm-ri__cardhead">
            <span className="adm-ri__cardtitle">Accordion Properties</span>
          </div>
          <div className="adm-ri__cardbody">
            <label className="adm-check adm-ri__hideon">
              <input
                type="checkbox"
                checked={item.openFirst}
                onChange={(e) => onChange({ ...item, openFirst: e.target.checked })}
              />{" "}
              Open first row by default
            </label>

            <div className="adm-ci__stack">
              {item.items.map((row, i) => (
                <div key={row.id} className="adm-ci__subcard">
                  <div className="adm-ci__subhead">
                    <strong>Item {i + 1}</strong>
                    <button
                      type="button"
                      className="adm-ci__del"
                      disabled={item.items.length <= 1}
                      onClick={() =>
                        onChange({ ...item, items: item.items.filter((_, idx) => idx !== i) })
                      }
                    >
                      ✕
                    </button>
                  </div>
                  <input
                    className="adm-input"
                    value={row.title}
                    placeholder="Question / title"
                    onChange={(e) =>
                      onChange(
                        {
                          ...item,
                          items: item.items.map((r, idx) =>
                            idx === i ? { ...r, title: e.target.value } : r,
                          ),
                        },
                        true,
                      )
                    }
                  />
                  <textarea
                    className="adm-input"
                    rows={3}
                    value={row.body}
                    placeholder="Answer / body"
                    onChange={(e) =>
                      onChange(
                        {
                          ...item,
                          items: item.items.map((r, idx) =>
                            idx === i ? { ...r, body: e.target.value } : r,
                          ),
                        },
                        true,
                      )
                    }
                  />
                </div>
              ))}
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  onChange({
                    ...item,
                    items: [
                      ...item.items,
                      {
                        id: makeComponentId("row"),
                        title: `Question ${item.items.length + 1}`,
                        body: "Provide a clear, concise answer here.",
                      },
                    ],
                  })
                }
              >
                + Add Accordion Item
              </Button>
            </div>
          </div>
        </section>
      );

    case "card":
      return (
        <>
          <section className="adm-ri__card" aria-label="Card properties">
            <div className="adm-ri__cardhead">
              <span className="adm-ri__cardtitle">Card Properties</span>
            </div>
            <div className="adm-ri__cardbody">
              <div className="adm-field">
                <label>Badge (optional)</label>
                <input
                  className="adm-input"
                  value={item.badge ?? ""}
                  onChange={(e) => onChange({ ...item, badge: e.target.value || undefined }, true)}
                />
              </div>
              <div className="adm-field">
                <label>Title</label>
                <input
                  className="adm-input"
                  value={item.title}
                  onChange={(e) => onChange({ ...item, title: e.target.value }, true)}
                />
              </div>
              <div className="adm-field">
                <label>Body</label>
                <textarea
                  className="adm-input"
                  rows={3}
                  value={item.body}
                  onChange={(e) => onChange({ ...item, body: e.target.value }, true)}
                />
              </div>
              <div className="adm-ri__ogbox">
                {item.image && (
                  <div className="adm-ri__ogthumb">
                    <ImageThumb
                      src={item.image.src}
                      title={item.title}
                      iconColor={item.image.iconColor}
                      iconBgColor={item.image.iconBgColor}
                    />
                  </div>
                )}
                <div className="adm-inline">
                  <Button size="sm" onClick={() => setMediaOpen(true)}>
                    {item.image
                      ? isLucideSrc(item.image.src)
                        ? "Change icon…"
                        : "Change image…"
                      : "Add image…"}
                  </Button>
                  {item.image && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onChange({ ...item, image: undefined })}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>
              {item.image && isLucideSrc(item.image.src) && (
                <LucideIconColors
                  src={item.image.src}
                  iconColor={item.image.iconColor}
                  iconBgColor={item.image.iconBgColor}
                  pageColors={pageColors}
                  disabled={disabled}
                  onChange={({ iconColor, iconBgColor }, coalesce) => {
                    if (!item.image) return;
                    const { iconColor: _c, iconBgColor: _b, ...rest } = item.image;
                    onChange(
                      {
                        ...item,
                        image: {
                          ...rest,
                          ...(iconColor ? { iconColor } : {}),
                          ...(iconBgColor ? { iconBgColor } : {}),
                        },
                      },
                      coalesce,
                    );
                  }}
                />
              )}
              {item.image && (
                <ImageFrameControl
                  value={{
                    imageScale: item.imageScale,
                    imagePosX: item.imagePosX,
                    imagePosY: item.imagePosY,
                  }}
                  previewSrc={item.image.src}
                  disabled={disabled}
                  onChange={(nextFrame, coalesce) => onChange({ ...item, ...nextFrame }, coalesce)}
                />
              )}
              <div className="adm-ri__num">
                <span>Corner Radius</span>
                <div className="adm-ri__numbox">
                  <input
                    type="number"
                    min={0}
                    max={64}
                    value={item.radiusPx ?? 16}
                    onChange={(e) =>
                      onChange(
                        {
                          ...item,
                          radiusPx: Math.min(64, Math.max(0, Number(e.target.value) || 0)),
                        },
                        true,
                      )
                    }
                  />
                  <em>px</em>
                </div>
              </div>
              <div className="adm-ri__ctrl">
                <div className="adm-ri__ctrlhead">
                  <span className="adm-ri__ctrllabel">Drop Shadow</span>
                </div>
                <div className="adm-ri__segrow adm-ri__segrow--5">
                  {SHADOW_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={cx("adm-ri__segbtn", item.shadow === opt.value && "is-active")}
                      onClick={() => onChange({ ...item, shadow: opt.value })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <MediaPicker
            open={mediaOpen}
            kind={item.image && isLucideSrc(item.image.src) ? "icon" : "image"}
            replacing={Boolean(item.image?.src)}
            onClose={() => setMediaOpen(false)}
            onPick={(img) => {
              const pickedIsLucide = isLucideSrc(img.src);
              const nextColor = pickedIsLucide
                ? (item.image?.iconColor ?? img.iconColor ?? "#1e1e1e")
                : undefined;
              const nextBg = pickedIsLucide
                ? (item.image?.iconBgColor ?? img.iconBgColor)
                : undefined;
              onChange({
                ...item,
                image: {
                  src: img.src,
                  width: img.width,
                  height: img.height,
                  ...(img.alt ? { alt: img.alt } : {}),
                  ...(nextColor ? { iconColor: nextColor } : {}),
                  ...(nextBg ? { iconBgColor: nextBg } : {}),
                },
              });
              setMediaOpen(false);
            }}
          />
        </>
      );

    case "callout":
      return (
        <section className="adm-ri__card" aria-label="Callout properties">
          <div className="adm-ri__cardhead">
            <span className="adm-ri__cardtitle">Quote / Callout</span>
          </div>
          <div className="adm-ri__cardbody">
            <div className="adm-field">
              <label>Quote Text</label>
              <textarea
                className="adm-input"
                rows={3}
                value={item.text}
                onChange={(e) => onChange({ ...item, text: e.target.value }, true)}
              />
            </div>
            <div className="adm-field">
              <label>Author / Attribution</label>
              <input
                className="adm-input"
                value={item.author ?? ""}
                onChange={(e) => onChange({ ...item, author: e.target.value || undefined }, true)}
              />
            </div>
            <FigmaColorControl
              label="Accent Bar Color"
              value={item.accentColor ?? ""}
              pageColors={pageColors}
              disabled={disabled}
              onChange={(accentColor, c) => onChange({ ...item, accentColor }, c)}
            />
          </div>
        </section>
      );

    case "badge":
      return (
        <section className="adm-ri__card" aria-label="Badge properties">
          <div className="adm-ri__cardhead">
            <span className="adm-ri__cardtitle">Badge / Pill</span>
          </div>
          <div className="adm-ri__cardbody">
            <div className="adm-field">
              <label>Label</label>
              <input
                className="adm-input"
                value={item.label}
                onChange={(e) => onChange({ ...item, label: e.target.value }, true)}
              />
            </div>
            <div className="adm-ri__ctrl">
              <div className="adm-ri__ctrlhead">
                <span className="adm-ri__ctrllabel">Tone</span>
              </div>
              <div className="adm-ri__segrow adm-ri__segrow--4">
                {(["brand", "neutral", "blue", "amber"] as const).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    className={cx("adm-ri__segbtn", item.tone === tone && "is-active")}
                    onClick={() => onChange({ ...item, tone })}
                  >
                    {tone.charAt(0).toUpperCase() + tone.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      );

    case "stats":
      return (
        <section className="adm-ri__card" aria-label="Metrics properties">
          <div className="adm-ri__cardhead">
            <span className="adm-ri__cardtitle">Metrics Row</span>
          </div>
          <div className="adm-ri__cardbody">
            <div className="adm-ci__stack">
              {item.items.map((st, i) => (
                <div key={st.id} className="adm-ci__subcard">
                  <div className="adm-ci__subhead">
                    <strong>Metric {i + 1}</strong>
                    <button
                      type="button"
                      className="adm-ci__del"
                      disabled={item.items.length <= 1}
                      onClick={() =>
                        onChange({ ...item, items: item.items.filter((_, idx) => idx !== i) })
                      }
                    >
                      ✕
                    </button>
                  </div>
                  <input
                    className="adm-input"
                    value={st.value}
                    placeholder="99.9%"
                    onChange={(e) =>
                      onChange(
                        {
                          ...item,
                          items: item.items.map((x, idx) =>
                            idx === i ? { ...x, value: e.target.value } : x,
                          ),
                        },
                        true,
                      )
                    }
                  />
                  <input
                    className="adm-input"
                    value={st.label}
                    placeholder="Production Uptime"
                    onChange={(e) =>
                      onChange(
                        {
                          ...item,
                          items: item.items.map((x, idx) =>
                            idx === i ? { ...x, label: e.target.value } : x,
                          ),
                        },
                        true,
                      )
                    }
                  />
                </div>
              ))}
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  onChange({
                    ...item,
                    items: [
                      ...item.items,
                      { id: makeComponentId("st"), value: "100+", label: "New Metric" },
                    ],
                  })
                }
              >
                + Add Metric
              </Button>
            </div>
          </div>
        </section>
      );

    case "divider":
      return (
        <section className="adm-ri__card" aria-label="Divider properties">
          <div className="adm-ri__cardhead">
            <span className="adm-ri__cardtitle">Divider</span>
          </div>
          <div className="adm-ri__cardbody">
            <div className="adm-ri__num">
              <span>Thickness</span>
              <div className="adm-ri__numbox">
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={item.thickness ?? 1}
                  onChange={(e) =>
                    onChange(
                      {
                        ...item,
                        thickness: Math.min(12, Math.max(1, Number(e.target.value) || 1)),
                      },
                      true,
                    )
                  }
                />
                <em>px</em>
              </div>
            </div>
            <div className="adm-ri__ctrl">
              <div className="adm-ri__ctrlhead">
                <span className="adm-ri__ctrllabel">Line Style</span>
              </div>
              <div className="adm-ri__segrow adm-ri__segrow--2">
                {(["solid", "dashed"] as const).map((ls) => (
                  <button
                    key={ls}
                    type="button"
                    className={cx("adm-ri__segbtn", item.lineStyle === ls && "is-active")}
                    onClick={() => onChange({ ...item, lineStyle: ls })}
                  >
                    {ls.charAt(0).toUpperCase() + ls.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <FigmaColorControl
              label="Line Color"
              value={item.color ?? ""}
              pageColors={pageColors}
              disabled={disabled}
              onChange={(color, c) => onChange({ ...item, color }, c)}
            />
          </div>
        </section>
      );

    case "spacer":
      return (
        <section className="adm-ri__card" aria-label="Spacer properties">
          <div className="adm-ri__cardhead">
            <span className="adm-ri__cardtitle">Spacer</span>
          </div>
          <div className="adm-ri__cardbody">
            <div className="adm-ri__num">
              <span>Height</span>
              <div className="adm-ri__numbox">
                <input
                  type="number"
                  min={8}
                  max={320}
                  value={item.heightPx}
                  onChange={(e) =>
                    onChange(
                      {
                        ...item,
                        heightPx: Math.min(320, Math.max(8, Number(e.target.value) || 8)),
                      },
                      true,
                    )
                  }
                />
                <em>px</em>
              </div>
            </div>
          </div>
        </section>
      );
  }
}
