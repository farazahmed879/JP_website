/** Viewport presets of the page builder canvas. Widths are the real CSS pixel widths the site is laid out at. */

export type DeviceClass = "desktop" | "tablet" | "mobile";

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
  desktop: "small-laptop",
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
