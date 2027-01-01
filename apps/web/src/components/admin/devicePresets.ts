/** Viewport presets of the page builder canvas. Widths & heights are the real CSS viewport dimensions. */

export type DeviceClass = "desktop" | "tablet" | "mobile";

/**
 * 9 completely isolated, non-overlapping responsive screen buckets:
 * layout/size/position edits saved in any bucket apply ONLY to that exact screen class & orientation
 * and never cascade into or overwrite other screens.
 */
export type ResponsiveBreakpoint =
  | "desktop"
  | "medium"
  | "macbook"
  | "laptop"
  | "tabletLandscape"
  | "tablet"
  | "mobileLandscape"
  | "mobile"
  | "mobileSm";

export const BREAKPOINT_ORDER: readonly ResponsiveBreakpoint[] = [
  "desktop",
  "medium",
  "macbook",
  "laptop",
  "tabletLandscape",
  "tablet",
  "mobileLandscape",
  "mobile",
  "mobileSm",
];

export const BREAKPOINT_LABELS: Record<ResponsiveBreakpoint, string> = {
  desktop: "Large Desktop",
  medium: "Medium",
  macbook: "MacBook",
  laptop: "Small Laptop",
  tabletLandscape: "Tablet Landscape",
  tablet: "Tablet Portrait",
  mobileLandscape: "Mobile Landscape",
  mobile: "Mobile Portrait",
  mobileSm: "Small Mobile",
};

export const BREAKPOINT_SHORT: Record<ResponsiveBreakpoint, string> = {
  desktop: "Large",
  medium: "Medium",
  macbook: "MacBook",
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
  if (width >= 1681) return "desktop";
  if (width >= 1481) return "medium";
  if (width >= 1441) return "macbook";
  const isLandscape = width > height;
  if (isLandscape) {
    if (width <= 1024 && height <= 500) return "mobileLandscape";
    if (width >= 1367 && width * 100 >= height * 156) return "macbook";
    if (width >= 1025 && width <= 1366 && width * 100 >= height * 156) return "laptop";
    if (width >= 744 && height >= 501 && width * 100 <= height * 155) return "tabletLandscape";
    return width >= 1367 ? "macbook" : width >= 1025 ? "laptop" : "mobileLandscape";
  }
  if (width <= 380) return "mobileSm";
  if (width <= 743) return "mobile";
  if (width <= 1050) return "tablet";
  return "macbook";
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
    { id: "ipad-mini", label: "iPad Mini", width: 744, height: 1133 },
    { id: "ipad-pro-13", label: "iPad Pro 13", width: 1032, height: 1376 },
    { id: "surface-pro-10", label: "Surface Pro 10", width: 960, height: 1440 },
  ],
  mobile: [
    { id: "iphone-se", label: "iPhone SE", width: 375, height: 667 },
    { id: "iphone-16", label: "iPhone 16", width: 393, height: 852 },
    { id: "iphone-16-pro-max", label: "iPhone 16 Pro Max", width: 440, height: 956 },
    { id: "pixel-9", label: "Pixel 9", width: 412, height: 915 },
    { id: "pixel-9-pro", label: "Pixel 9 Pro", width: 427, height: 952 },
    { id: "pixel-10", label: "Pixel 10", width: 412, height: 924 },
    { id: "galaxy-a55", label: "Samsung Galaxy A55", width: 360, height: 780 },
  ],
};

export const DEFAULT_PRESET_ID: Record<DeviceClass, string> = {
  desktop: "macbook",
  tablet: "ipad-mini",
  mobile: "iphone-16",
};

export function findPreset(device: DeviceClass, presetId: string): DevicePreset {
  const list = DEVICE_PRESETS[device];
  return (
    list.find((p) => p.id === presetId) ??
    list.find((p) => p.id === DEFAULT_PRESET_ID[device]) ??
    list[0]!
  );
}
