import { z } from "zod";

/**
 * Per-screen outer container margin & max content width overrides.
 * Stored in one of the 9 isolated responsive screen buckets so adjustments on one device
 * (e.g. Tablet Portrait / iPad Mini or MacBook) never leak into other screens.
 */
export const deviceMarginBucketSchema = z.object({
  /** Symmetric left & right outer margin around `.container` in px (0..320). */
  marginX: z.number().min(0).max(320).optional(),
  /** Optional individual left outer margin in px (0..320, overrides `marginX` when unlinked). */
  marginLeft: z.number().min(0).max(320).optional(),
  /** Optional individual right outer margin in px (0..320, overrides `marginX` when unlinked). */
  marginRight: z.number().min(0).max(320).optional(),
  /** Optional maximum inner content width in px (320..3840). Unset = full viewport width minus side margins. */
  maxWidth: z.number().min(320).max(3840).optional(),
});

export const deviceMarginsSchema = z.object({
  desktop: deviceMarginBucketSchema.optional(),
  medium: deviceMarginBucketSchema.optional(),
  macbook: deviceMarginBucketSchema.optional(),
  laptop: deviceMarginBucketSchema.optional(),
  tabletLandscape: deviceMarginBucketSchema.optional(),
  tablet: deviceMarginBucketSchema.optional(),
  mobileLandscape: deviceMarginBucketSchema.optional(),
  mobile: deviceMarginBucketSchema.optional(),
  mobileSm: deviceMarginBucketSchema.optional(),
});

export const siteLayoutSchema = z.object({
  margins: deviceMarginsSchema.optional(),
});

export const DEFAULT_SITE_LAYOUT: SiteLayout = {
  margins: {},
};

export type DeviceMarginBucket = z.infer<typeof deviceMarginBucketSchema>;
export type DeviceMargins = z.infer<typeof deviceMarginsSchema>;
export type SiteLayout = z.infer<typeof siteLayoutSchema>;
