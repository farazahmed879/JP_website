"use client";

import {
  getFormCategoryLabel,
  type FormCategory,
  type MarketingFormsDirectoryResponse,
} from "@jp/schemas";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cx } from "@/lib/cx";
import { useApi } from "../api";
import { Badge, Empty, Loading, Notice, PageHeader } from "../ui";

function categoryBadgeTone(category: FormCategory): "green" | "blue" | "amber" | "neutral" {
  switch (category) {
    case "general_enquiry":
      return "blue";
    case "project_pitch":
      return "amber";
    case "strategy_call":
      return "green";
    case "partnership":
      return "neutral";
    case "careers":
      return "green";
  }
}

export function MarketingForms() {
  const { data, error } = useApi<MarketingFormsDirectoryResponse>("/admin/marketing/forms");
  const [selectedCategory, setSelectedCategory] = useState<FormCategory | "all">("all");
  const [query, setQuery] = useState("");

  const filteredForms = useMemo(() => {
    const list = data?.forms ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((f) => {
      if (selectedCategory !== "all" && f.formCategory !== selectedCategory) return false;
      if (!q) return true;
      return (
        f.formName.toLowerCase().includes(q) ||
        f.locationLabel.toLowerCase().includes(q) ||
        getFormCategoryLabel(f.formCategory).toLowerCase().includes(q) ||
        (f.defaultPath?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [data?.forms, selectedCategory, query]);

  return (
    <>
      <PageHeader
        title="Website Forms"
        description="Read-only directory of all 17 website form placements across 5 categories, with live submission counts."
        actions={
          <Link href="/admin/leads" className="adm-btn adm-btn--secondary">
            Open Enquiries Inbox →
          </Link>
        }
      />

      {error && <Notice tone="error">{error}</Notice>}

      {!data ? (
        <Loading shape="stats" />
      ) : (
        <>
          <div className="adm-forms-cats" role="region" aria-label="Form categories summary">
            {data.categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={cx("adm-stat", "adm-stat--btn", active && "is-selected")}
                  onClick={() => setSelectedCategory(active ? "all" : cat.id)}
                >
                  <div className="adm-forms-cat__top">
                    <Badge tone={categoryBadgeTone(cat.id)}>{cat.shortLabel}</Badge>
                    <span className="adm-forms-cat__places">
                      {cat.placementCount} {cat.placementCount === 1 ? "form" : "forms"}
                    </span>
                  </div>
                  <strong>{cat.submissions}</strong>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {data.totals.legacySubmissions > 0 && (
            <Notice tone="info">
              <strong>{data.totals.legacySubmissions}</strong> older submission
              {data.totals.legacySubmissions === 1 ? "" : "s"} were received before form-source
              tracking was enabled and appear as <em>Legacy / Unspecified</em> in the inbox.
            </Notice>
          )}

          <div className="adm-mkt-toolbar">
            <div className="adm-mkt-pills" role="tablist" aria-label="Filter by form category">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === "all"}
                className={cx("adm-mkt-pill", selectedCategory === "all" && "is-active")}
                onClick={() => setSelectedCategory("all")}
              >
                All ({data.forms.length})
              </button>
              {data.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat.id}
                  className={cx("adm-mkt-pill", selectedCategory === cat.id && "is-active")}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  {cat.shortLabel} ({cat.placementCount})
                </button>
              ))}
            </div>
            <input
              type="search"
              className="adm-input adm-mkt-search"
              placeholder="Search form name or page…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Filter forms"
            />
          </div>

          {filteredForms.length === 0 ? (
            <Empty>No form placements match that filter.</Empty>
          ) : (
            <div className="adm-card adm-card--flush adm-mkt-tablewrap">
              <table className="adm-table adm-table--rows">
                <thead>
                  <tr>
                    <th>Form Name</th>
                    <th>Category</th>
                    <th>Location / Page</th>
                    <th>Destination Inbox</th>
                    <th className="adm-num">Submissions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredForms.map((item) => {
                    const inboxHref =
                      item.inbox === "careers"
                        ? "/admin/careers"
                        : `/admin/leads?formCategory=${encodeURIComponent(item.formCategory)}`;
                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.formName}</strong>
                        </td>
                        <td>
                          <Badge tone={categoryBadgeTone(item.formCategory)}>
                            {getFormCategoryLabel(item.formCategory)}
                          </Badge>
                        </td>
                        <td>
                          <div className="adm-forms-loc">
                            <span>{item.locationLabel}</span>
                            {item.defaultPath && (
                              <code className="adm-attr-code">{item.defaultPath}</code>
                            )}
                          </div>
                        </td>
                        <td>
                          <Link href={inboxHref} className="adm-rowlink">
                            {item.inbox === "careers" ? "Job applications" : "Enquiries"}
                          </Link>
                        </td>
                        <td className="adm-num">
                          {item.submissions > 0 ? (
                            <Link href={inboxHref} className="adm-mkt-enqlink">
                              <Badge tone="green">{item.submissions}</Badge>
                            </Link>
                          ) : (
                            <span className="adm-muted">0</span>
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
