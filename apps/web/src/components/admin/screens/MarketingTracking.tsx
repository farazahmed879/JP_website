"use client";

import type { MarketingSettings } from "@jp/schemas";
import { useState } from "react";
import { ApiError, api, errorMessage, useApi } from "../api";
import {
  Badge,
  Button,
  Loading,
  Notice,
  PageHeader,
  TextInput,
  formatDate,
  useToast,
  useUnsavedWarning,
} from "../ui";

type MarketingSettingsResponse = {
  settings: MarketingSettings;
  updatedAt: string | null;
};

type FormState = {
  gtmId: string;
  ga4MeasurementId: string;
  clarityProjectId: string;
  clarityProjectUrl: string;
  googleSiteVerification: string;
  bingSiteVerification: string;
  trackingEnabled: boolean;
};

const EMPTY_FORM: FormState = {
  gtmId: "",
  ga4MeasurementId: "",
  clarityProjectId: "",
  clarityProjectUrl: "",
  googleSiteVerification: "",
  bingSiteVerification: "",
  trackingEnabled: true,
};

function toFormState(s: MarketingSettings): FormState {
  return {
    gtmId: s.gtmId ?? "",
    ga4MeasurementId: s.ga4MeasurementId ?? "",
    clarityProjectId: s.clarityProjectId ?? "",
    clarityProjectUrl: s.clarityProjectUrl ?? "",
    googleSiteVerification: s.googleSiteVerification ?? "",
    bingSiteVerification: s.bingSiteVerification ?? "",
    trackingEnabled: s.trackingEnabled,
  };
}

export function MarketingTracking() {
  const { data, error, reload } = useApi<MarketingSettingsResponse>("/admin/marketing/settings");
  const toast = useToast();

  const [draft, setDraft] = useState<FormState | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [savedBanner, setSavedBanner] = useState<{
    at: string;
    revalidated: boolean;
  } | null>(null);

  const serverForm = data ? toFormState(data.settings) : EMPTY_FORM;
  const form = draft ?? serverForm;
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(serverForm);
  useUnsavedWarning(dirty);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setDraft((prev) => ({ ...(prev ?? serverForm), [key]: value }));
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    setSavedBanner(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setSavedBanner(null);
    try {
      const res = await api<{
        ok: boolean;
        settings: MarketingSettings;
        updatedAt: string | null;
        revalidated: boolean;
      }>("/admin/marketing/settings", {
        method: "PUT",
        body: {
          gtmId: form.gtmId,
          ga4MeasurementId: form.ga4MeasurementId,
          clarityProjectId: form.clarityProjectId,
          clarityProjectUrl: form.clarityProjectUrl,
          googleSiteVerification: form.googleSiteVerification,
          bingSiteVerification: form.bingSiteVerification,
          trackingEnabled: form.trackingEnabled,
        },
      });
      await reload();
      setDraft(null);
      setSavedBanner({
        at: res.updatedAt ?? new Date().toISOString(),
        revalidated: res.revalidated,
      });
      toast("success", "Tracking & verification settings saved.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        setErrors(err.details);
        toast("error", "Please fix the highlighted fields.");
      } else {
        toast("error", errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  }

  function resetDraft() {
    setDraft(null);
    setErrors({});
    setSavedBanner(null);
  }

  const activeScriptCount = [form.gtmId, form.ga4MeasurementId, form.clarityProjectId].filter(
    (v) => v.trim().length > 0,
  ).length;
  const activeVerificationCount = [form.googleSiteVerification, form.bingSiteVerification].filter(
    (v) => v.trim().length > 0,
  ).length;

  return (
    <>
      <PageHeader
        title="Tracking & Verification"
        description="Manage Google Tag Manager, GA4, Microsoft Clarity, and search engine ownership meta tags for the public website."
        actions={
          data ? (
            <Badge tone={form.trackingEnabled ? "green" : "amber"}>
              {form.trackingEnabled ? "Public Tracking Enabled" : "Public Tracking Paused"}
            </Badge>
          ) : undefined
        }
      />

      {error && <Notice tone="error">{error}</Notice>}

      {savedBanner && (
        <Notice tone="success">
          <strong>Settings saved.</strong>{" "}
          {savedBanner.revalidated
            ? "Public site cache revalidated immediately — changes are live on public pages."
            : "Saved to database (public cache will refresh on next page build)."}{" "}
          <span className="adm-muted">({formatDate(savedBanner.at)})</span>
        </Notice>
      )}

      {!data ? (
        <Loading shape="form" rows={6} />
      ) : (
        <form onSubmit={onSubmit} noValidate>
          {/* Master Enable Public Tracking Toggle */}
          <section className="adm-card adm-mkt-master">
            <div className="adm-mkt-master__row">
              <div>
                <h2>Enable Public Tracking</h2>
                <p className="adm-muted">
                  Master switch for GTM, GA4, and Microsoft Clarity scripts on public visitor pages.
                  Tracking scripts are <strong>never</strong> loaded inside <code>/admin/*</code> or{" "}
                  <code>/admin/live-preview/*</code>.
                </p>
              </div>
              <label className="adm-switch" aria-label="Enable Public Tracking">
                <input
                  type="checkbox"
                  checked={form.trackingEnabled}
                  onChange={(e) => setField("trackingEnabled", e.target.checked)}
                />
                <span className="adm-switch__track" aria-hidden="true">
                  <span className="adm-switch__thumb" />
                </span>
                <span className="adm-switch__label">
                  {form.trackingEnabled ? "Enabled" : "Paused"}
                </span>
              </label>
            </div>
          </section>

          <div className="adm-grid2">
            {/* Analytics & Tag Containers */}
            <section className="adm-card">
              <h2>Analytics &amp; Tag Containers</h2>
              <TextInput
                label="Google Tag Manager (GTM ID)"
                placeholder="GTM-XXXXXXX"
                hint="Expected format: GTM-XXXXXXX (container ID from tagmanager.google.com). Leave blank to disable."
                value={form.gtmId}
                error={errors.gtmId}
                autoComplete="off"
                spellCheck={false}
                onValue={(v) => setField("gtmId", v)}
              />
              <TextInput
                label="Google Analytics 4 (Measurement ID)"
                placeholder="G-XXXXXXXXXX"
                hint="Expected format: G-XXXXXXXXXX (from GA4 Admin → Data Streams). Leave blank if GA4 is already triggered inside GTM."
                value={form.ga4MeasurementId}
                error={errors.ga4MeasurementId}
                autoComplete="off"
                spellCheck={false}
                onValue={(v) => setField("ga4MeasurementId", v)}
              />
              <TextInput
                label="Microsoft Clarity Project ID"
                placeholder="abc123xyz0"
                hint="Expected format: alphanumeric Project ID (from Clarity Settings → Setup → Tracking code)."
                value={form.clarityProjectId}
                error={errors.clarityProjectId}
                autoComplete="off"
                spellCheck={false}
                onValue={(v) => setField("clarityProjectId", v)}
              />
              <TextInput
                label="Microsoft Clarity Dashboard URL"
                type="url"
                placeholder="https://clarity.microsoft.com/projects/view/abc123xyz0"
                hint="Base Clarity project URL used for deep-linking directly to heatmaps and session recordings."
                value={form.clarityProjectUrl}
                error={errors.clarityProjectUrl}
                autoComplete="off"
                spellCheck={false}
                onValue={(v) => setField("clarityProjectUrl", v)}
              />
            </section>

            {/* Search Engine Verification & Live Status */}
            <div className="adm-mkt-col">
              <section className="adm-card">
                <h2>Search Engine Verification</h2>
                <TextInput
                  label="Google Search Console Verification"
                  placeholder="abcDEF123456_verification_token"
                  hint={
                    <>
                      Paste only the <code>content</code> token from{" "}
                      <code>
                        &lt;meta name=&quot;google-site-verification&quot; content=&quot;…&quot;
                        /&gt;
                      </code>
                      . Verification meta tags stay active even if tracking scripts are paused.
                    </>
                  }
                  value={form.googleSiteVerification}
                  error={errors.googleSiteVerification}
                  autoComplete="off"
                  spellCheck={false}
                  onValue={(v) => setField("googleSiteVerification", v)}
                />
                <TextInput
                  label="Bing Webmaster Tools Verification"
                  placeholder="0123456789ABCDEF0123456789ABCDEF"
                  hint={
                    <>
                      Paste only the <code>content</code> token from{" "}
                      <code>
                        &lt;meta name=&quot;msvalidate.01&quot; content=&quot;…&quot; /&gt;
                      </code>
                      .
                    </>
                  }
                  value={form.bingSiteVerification}
                  error={errors.bingSiteVerification}
                  autoComplete="off"
                  spellCheck={false}
                  onValue={(v) => setField("bingSiteVerification", v)}
                />
              </section>

              <section className="adm-card">
                <h2>Deployment Status</h2>
                <dl className="adm-dl">
                  <dt>Tracking scripts</dt>
                  <dd>
                    {activeScriptCount === 0
                      ? "None configured"
                      : form.trackingEnabled
                        ? `${activeScriptCount} configured (loading asynchronously)`
                        : `${activeScriptCount} configured (paused by master toggle)`}
                  </dd>
                  <dt>Verification tags</dt>
                  <dd>
                    {activeVerificationCount === 0
                      ? "None configured"
                      : `${activeVerificationCount} meta tag${activeVerificationCount > 1 ? "s" : ""} injected in public <head>`}
                  </dd>
                  <dt>Admin isolation</dt>
                  <dd>
                    <Badge tone="green">Enforced</Badge> — excluded from <code>/admin/*</code> &amp;{" "}
                    <code>/admin/live-preview/*</code>
                  </dd>
                  <dt>Last saved</dt>
                  <dd>{data.updatedAt ? formatDate(data.updatedAt) : "Not saved yet"}</dd>
                </dl>
              </section>
            </div>
          </div>

          <div className="adm-mkt-actions">
            <Button type="submit" variant="primary" busy={busy} disabled={!dirty && !busy}>
              Save tracking settings
            </Button>
            {dirty && (
              <Button variant="ghost" disabled={busy} onClick={resetDraft}>
                Discard unsaved changes
              </Button>
            )}
          </div>
        </form>
      )}
    </>
  );
}
