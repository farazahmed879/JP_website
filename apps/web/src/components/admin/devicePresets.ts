/** Viewport presets of the page builder canvas. Widths & heights are the real CSS viewport dimensions. */

export type DeviceClass = "desktop" | "tablet" | "mobile";

/**
 * 7 completely isolated, non-overlapping responsive screen buckets:
 * edits saved in any bucket apply ONLY to that exact screen class & orientation
 * and never cascade into or overwrite other screens.
 */
export type ResponsiveBreakpoint =
  "desktop" | "laptop" | "tabletLandscape" | "tablet" | "mobileLandscape" | "mobile" | "mobileSm";

export const BREAKPOINT_ORDER: readonly ResponsiveBreakpoint[] = [
  "desktop",
  "laptop",
  "tabletLandscape",
  "tablet",
  "mobileLandscape",
  "mobile",
  "mobileSm",
];

export const BREAKPOINT_LABELS: Record<ResponsiveBreakpoint, string> = {
  desktop: "Desktop",
  laptop: "Small Laptop",
  tabletLandscape: "Tablet Landscape",
  tablet: "Tablet Portrait",
  mobileLandscape: "Mobile Landscape",
  mobile: "Mobile Portrait",
  mobileSm: "Small Mobile",
};

export const BREAKPOINT_SHORT: Record<ResponsiveBreakpoint, string> = {
  desktop: "Desktop",
  laptop: "Laptop",
  tabletLandscape: "Tab Land.",
  tablet: "Tab Port.",
  mobileLandscape: "Mob Land.",
  mobile: "Mob Port.",
  mobileSm: "≤380 Port.",
};

/**
 * Maps an exact CSS viewport `(width, height)` to its unique, mutually exclusive responsive bucket.
 * Kept 1-to-1 with the disjoint `@media` queries in `responsiveCss.ts`.
 */
export function breakpointForViewport(width: number, height: number): ResponsiveBreakpoint {
  if (width >= 1367) return "desktop";
  const isLandscape = width > height;
  if (isLandscape) {
    if (width <= 1024 && height <= 500) return "mobileLandscape";
    if (width >= 1025 && width * 1000 >= height * 1601) return "laptop";
    if (width >= 744 && height >= 501 && width * 10 <= height * 16) return "tabletLandscape";
    return width >= 1025 ? "laptop" : "mobileLandscape";
  }
  if (width <= 380) return "mobileSm";
  if (width <= 743) return "mobile";
  if (width <= 1024) return "tablet";
  return "desktop";
}

export function breakpointForWidth(width: number): ResponsiveBreakpoint {
  return breakpointForViewport(width, width >= 1025 ? 800 : 1024);
}

export type DevicePreset = {
  id: string;
  label: string;
  width: number;
  height: number;
};

export const DEVICE_LABELS: Record<DeviceClass, string> = {
  desktop: "Desktop",
  tablet: "Tablet",
  mobile: "Mobile",
};

export const DEVICE_PRESETS: Record<DeviceClass, readonly DevicePreset[]> = {
  desktop: [
    { id: "4k", label: "4K Screen", width: 3840, height: 2160 },
    { id: "large-laptop", label: "Large Laptop", width: 1920, height: 1080 },
    { id: "medium", label: "Medium", width: 1536, height: 864 },
    { id: "macbook", label: "MacBook", width: 1440, height: 900 },
    { id: "small-laptop", label: "Small Laptop", width: 1280, height: 720 },
  ],
  tablet: [
    { id: "ipad-pro", label: 'iPad Pro 12.9"', width: 1024, height: 1366 },
    { id: "ipad-air", label: "iPad Air", width: 820, height: 1180 },
    { id: "galaxy-tab", label: "Galaxy Tab S", width: 800, height: 1280 },
    { id: "ipad", label: "iPad", width: 768, height: 1024 },
    { id: "ipad-mini", label: "iPad Mini", width: 744, height: 1133 },
  ],
  mobile: [
    { id: "iphone-pro-max", label: "iPhone Pro Max", width: 430, height: 932 },
    { id: "pixel", label: "Pixel", width: 412, height: 915 },
    { id: "iphone", label: "iPhone", width: 390, height: 844 },
    { id: "iphone-se", label: "iPhone SE", width: 375, height: 667 },
    { id: "galaxy-s", label: "Galaxy S", width: 360, height: 800 },
  ],
};

export const DEFAULT_PRESET_ID: Record<DeviceClass, string> = {
  desktop: "macbook",
  tablet: "ipad",
  mobile: "iphone",
};

export function findPreset(device: DeviceClass, presetId: string): DevicePreset {
  const list = DEVICE_PRESETS[device];
  return (
    list.find((p) => p.id === presetId) ??
    list.find((p) => p.id === DEFAULT_PRESET_ID[device]) ??
    list[0]!
  );
}
