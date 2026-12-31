import {
  WEBSITE_FORMS_REGISTRY,
  getDefaultFormConfig,
  pickPublicMarketingSettings,
  type FormFieldConfig,
  type PublicFormConfig,
} from "@jp/schemas";
import { Router } from "express";
import { FormConfigModel } from "../models/form-config";
import { MarketingSettingsModel } from "../models/marketing-settings";

/**
 * Public Marketing & SEO settings and public form definitions read by the Next.js site.
 * Strictly whitelists only public tracking IDs, verification tokens, and form field schemas
 * (never SMTP credentials or recipient email addresses).
 */
export const publicMarketingRouter = Router();

publicMarketingRouter.use((_req, res, next) => {
  res.set("Cache-Control", "no-cache");
  next();
});

publicMarketingRouter.get("/settings", async (_req, res) => {
  const doc = await MarketingSettingsModel.findOne({ key: "singleton" }).lean();
  res.json({ settings: pickPublicMarketingSettings(doc) });
});

publicMarketingRouter.get("/forms", async (_req, res) => {
  const savedDocs = await FormConfigModel.find({}).lean();
  const byId = new Map(savedDocs.map((d) => [d.formId, d]));
  const forms: Record<string, PublicFormConfig> = {};

  for (const placement of WEBSITE_FORMS_REGISTRY) {
    const saved = byId.get(placement.id);
    if (saved) {
      const defaults = getDefaultFormConfig(placement.id);
      forms[placement.id] = {
        formId: placement.id,
        heading: saved.heading ?? defaults.heading,
        ...(typeof saved.subheading === "string"
          ? { subheading: saved.subheading }
          : defaults.subheading !== undefined
            ? { subheading: defaults.subheading }
            : {}),
        submitLabel: saved.submitLabel ?? defaults.submitLabel,
        fields: (saved.fields ?? []).map((f) => ({
          key: f.key,
          label: f.label,
          type: f.type,
          ...(f.placeholder ? { placeholder: f.placeholder } : {}),
          required: Boolean(f.required),
          ...(f.builtIn ? { builtIn: true } : {}),
          ...(Array.isArray(f.options) && f.options.length > 0 ? { options: f.options } : {}),
          ...(f.multiple ? { multiple: true } : {}),
        })) as FormFieldConfig[],
      };
    }
  }
  res.json({ forms });
});
