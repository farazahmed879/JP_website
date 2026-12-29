"use client";

import type { AnalyticsDashboardData, AnalyticsPageRow, AnalyticsRange } from "@jp/schemas";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cx } from "@/lib/cx";
import { api, errorMessage, useApi } from "../api";
import { Badge, Button, Empty, Loading, Notice, PageHeader, formatDate, useToast } from "../ui";

const RANGE_OPTIONS: Array<{ value: AnalyticsRange; label: string; caption: string }> = [
  { value: "7d", label: "7d", caption: "Last 7 days" },
  { value: "30d", label: "30d", caption: "Last 30 days" },
  { value: "90d", label: "90d", caption: "Last 90 days" },
];

function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}

function pagePath(slug: string): string {
  return slug ? `/${slug}` : "/";
}

/**
 * Builds a Microsoft Clarity Heatmaps deep-link pre-filtered to a specific page URL.
 * Prefers `clarityProjectUrl` from Phase 1 settings; falls back to `clarityProjectId`.
 */
function buildClarityHeatmapUrl(
  clarity: AnalyticsDashboardData["clarity"],
  siteUrl: string,
  slug: string,
): string | null {
  const baseRaw =
    clarity.projectUrl?.trim() ||
    (clarity.projectId?.trim()
      ? `https://clarity.microsoft.com/projects/view/${encodeURIComponent(clarity.projectId.trim())}/heatmaps`
      : "");
  if (!baseRaw) return null;

  try {
    const base = new URL(baseRaw);
    const trimmedPath = base.pathname.replace(/\/+$/, "");
    if (!trimmedPath.endsWith("/heatmaps")) {
      base.pathname = `${trimmedPath}/heatmaps`;
    }
    const targetPage = new URL(pagePath(slug), siteUrl).toString();
    base.searchParams.set("URL", targetPage);
    return base.toString();
  } catch {
    return null;
  }
}

export function MarketingAnalytics() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [query, setQuery] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [syncedOverride, setSyncedOverride] = useState<{
    range: AnalyticsRange;
    payload: AnalyticsDashboardData;
  } | null>(null);
  const toast = useToast();

  const {
    data: fetched,
    error,
    reload,
  } = useApi<AnalyticsDashboardData>(`/admin/marketing/analytics?range=${range}`);

  const data = syncedOverride && syncedOverride.range === range ? syncedOverride.payload : fetched;

  const activeRangeMeta = RANGE_OPTIONS.find((r) => r.value === range) ?? RANGE_OPTIONS[1]!;

  async function handleSync() {
    if (syncing) return;
    setSyncing(true);
    try {
      const result = await api<AnalyticsDashboardData>("/admin/marketing/analytics/sync", {
        method: "POST",
        body: { range },
      });
      setSyncedOverride({ range, payload: result });
      const syncInfo = result.syncResult;
      if (syncInfo?.synced) {
        toast(
          "success",
          `Synced ${syncInfo.upsertedCount} page snapshot${syncInfo.upsertedCount === 1 ? "" : "s"} (${range}).`,
        );
      } else if (syncInfo?.warnings?.length) {
        toast("error", syncInfo.warnings[0]!);
      } else {
        toast("success", "Analytics refreshed.");
      }
      void reload();
    } catch (err) {
      toast("error", errorMessage(err));
    } finally {
      setSyncing(false);
    }
  }

  function changeRange(next: AnalyticsRange) {
    setRange(next);
    setSyncedOverride(null);
  }

  const filteredPages = useMemo<AnalyticsPageRow[]>(() => {
    const pages = data?.pages ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        pagePath(p.slug).toLowerCase().includes(q) ||
        (p.topSource?.toLowerCase().includes(q) ?? false),
    );
  }, [data?.pages, query]);

  const anyDisconnected = Boolean(
    data && (!data.connected.ga4 || !data.connected.gsc || !data.connected.clarity),
  );
  const hasGa4Data = Boolean(data && (data.connected.ga4 || data.totals.sessions > 0));
  const hasGscData = Boolean(
    data && (data.connected.gsc || data.totals.gscClicks > 0 || data.totals.gscImpressions > 0),
  );

  return (
    <>
      <PageHeader
        title="Analytics & Heatmaps"
        description="Page-level traffic, organic search metrics, live CRM enquiries, and Microsoft Clarity heatmaps."
        actions={
          <div className="adm-mkt-an-head">
            <div className="adm-tabs" role="tablist" aria-label="Date range">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={range === opt.value}
                  onClick={() => changeRange(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <Button variant="primary" busy={syncing} onClick={handleSync}>
              {syncing ? "Syncing…" : "Sync Now"}
            </Button>
          </div>
        }
      />

      {error && <Notice tone="error">{error}</Notice>}

      {!data ? (
        <Loading shape="stats" />
      ) : (
        <>
          <section className="adm-card adm-mkt-conn" aria-label="Integration connection status">
            <div className="adm-mkt-conn__row">
              <div className="adm-mkt-conn__list">
                <div className="adm-mkt-conn__item">
                  <span className="adm-mkt-conn__name">GA4</span>
                  <Badge tone={data.connected.ga4 ? "green" : "amber"}>
                    {data.connected.ga4 ? "Connected" : "Not configured"}
                  </Badge>
                </div>
                <div className="adm-mkt-conn__item">
                  <span className="adm-mkt-conn__name">Google Search Console</span>
                  <Badge tone={data.connected.gsc ? "green" : "amber"}>
                    {data.connected.gsc ? "Connected" : "Not configured"}
                  </Badge>
                </div>
                <div className="adm-mkt-conn__item">
                  <span className="adm-mkt-conn__name">Microsoft Clarity</span>
                  <Badge tone={data.connected.clarity ? "green" : "amber"}>
                    {data.connected.clarity ? "Connected" : "Not configured"}
                  </Badge>
                </div>
              </div>

              <div className="adm-mkt-conn__actions">
                {data.lastSyncedAt && (
                  <span className="adm-muted adm-mkt-conn__sync">
                    Last synced {formatDate(data.lastSyncedAt)}
                  </span>
                )}
                <Link
                  href="/admin/marketing/tracking"
                  className={cx(
                    "adm-btn",
                    "adm-btn--sm",
                    anyDisconnected ? "adm-btn--secondary" : "adm-btn--ghost",
                  )}
                >
                  {anyDisconnected ? "Configure Tracking & IDs →" : "Tracking Settings"}
                </Link>
              </div>
            </div>

            {(!data.connected.ga4 || !data.connected.gsc) && (
              <p className="adm-mkt-conn__hint">
                First-party <strong>CRM Website Enquiries</strong> are live right now from your
                database. To pull GA4 sessions and Search Console clicks into this dashboard, set{" "}
                <code>GA4_PROPERTY_ID</code>, <code>GSC_SITE_URL</code>, and{" "}
                <code>GOOGLE_SERVICE_ACCOUNT_JSON</code> on the API server and click{" "}
                <strong>Sync Now</strong>.
              </p>
            )}
          </section>

          {data.syncResult?.warnings && data.syncResult.warnings.length > 0 && (
            <Notice tone="info">
              {data.syncResult.warnings.map((w, i) => (
                <div key={i}>{w}</div>
              ))}
            </Notice>
          )}

          <div className="adm-stats">
            <div className="adm-stat">
              <strong>{hasGa4Data ? formatNumber(data.totals.sessions) : "—"}</strong>
              <span>Total Sessions ({activeRangeMeta.label})</span>
            </div>
            <div className="adm-stat">
              <strong>{hasGscData ? formatNumber(data.totals.gscClicks) : "—"}</strong>
              <span>Organic Search Clicks ({activeRangeMeta.label})</span>
            </div>
            <div className="adm-stat">
              <strong>{hasGscData ? formatNumber(data.totals.gscImpressions) : "—"}</strong>
              <span>Search Impressions ({activeRangeMeta.label})</span>
            </div>
            <Link
              href="/admin/leads"
              className={`adm-stat${data.totals.enquiries > 0 ? " is-highlight" : ""}`}
            >
              <strong>{formatNumber(data.totals.enquiries)}</strong>
              <span>Website Enquiries ({activeRangeMeta.label})</span>
            </Link>
          </div>

          <div className="adm-mkt-toolbar">
            <div className="adm-mkt-an-meta">
              <h2>Per-Page Performance</h2>
              <span className="adm-muted">
                {filteredPages.length} published page{filteredPages.length === 1 ? "" : "s"} ·{" "}
                {activeRangeMeta.caption}
              </span>
            </div>
            <input
              type="search"
              className="adm-input adm-mkt-search"
              placeholder="Filter by page title, slug or source…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Filter pages"
            />
          </div>

          {filteredPages.length === 0 ? (
            <Empty>No published pages match that filter.</Empty>
          ) : (
            <div className="adm-card adm-card--flush adm-mkt-tablewrap">
              <table className="adm-table adm-table--rows">
                <thead>
                  <tr>
                    <th>Page</th>
                    <th className="adm-num">Sessions</th>
                    <th>Top Source</th>
                    <th className="adm-num">GSC Clicks</th>
                    <th className="adm-num">Avg. Position</th>
                    <th className="adm-num">CRM Enquiries</th>
                    <th>Heatmap</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPages.map((p) => {
                    const path = pagePath(p.slug);
                    const heatmapUrl = buildClarityHeatmapUrl(data.clarity, data.siteUrl, p.slug);
                    return (
                      <tr key={p.slug || "__home__"}>
                        <td>
                          <div className="adm-mkt-pagecell">
                            <Link
                              href={`/admin/pages/edit?slug=${encodeURIComponent(p.slug)}`}
                              className="adm-rowlink"
                            >
                              {p.title}
                            </Link>
                            <code className="adm-attr-code">{path}</code>
                          </div>
                        </td>
                        <td className="adm-num">
                          {hasGa4Data ? (
                            formatNumber(p.sessions)
                          ) : (
                            <span className="adm-muted">—</span>
                          )}
                        </td>
                        <td>
                          {p.topSource ? (
                            <Badge tone="blue">{p.topSource}</Badge>
                          ) : (
                            <span className="adm-muted">—</span>
                          )}
                        </td>
                        <td className="adm-num">
                          {hasGscData ? (
                            formatNumber(p.gscClicks)
                          ) : (
                            <span className="adm-muted">—</span>
                          )}
                        </td>
                        <td className="adm-num">
                          {hasGscData && p.gscPosition > 0 ? (
                            p.gscPosition.toFixed(1)
                          ) : (
                            <span className="adm-muted">—</span>
                          )}
                        </td>
                        <td className="adm-num">
                          {p.enquiries > 0 ? (
                            <Link href="/admin/leads" className="adm-mkt-enqlink">
                              <Badge tone="green">{p.enquiries}</Badge>
                            </Link>
                          ) : (
                            <span className="adm-muted">0</span>
                          )}
                        </td>
                        <td className="adm-nowrap">
                          {heatmapUrl ? (
                            <a
                              href={heatmapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="adm-btn adm-btn--secondary adm-btn--sm"
                            >
                              View Heatmap ↗
                            </a>
                          ) : (
                            <Link
                              href="/admin/marketing/tracking"
                              className="adm-btn adm-btn--ghost adm-btn--sm"
                              title="Add a Microsoft Clarity Project ID or URL in Tracking & Verification"
                            >
                              Set up Clarity
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
