"use client";

import type { Navigation } from "@jp/schemas";
import Link from "next/link";
import { useApi } from "../api";
import { Badge, Loading, Notice, PageHeader } from "../ui";

/**
 * Menus & footer landing screen (`/admin/navigation`): presents two dedicated studio pages —
 * Header (`/admin/navigation/header`) and Footer (`/admin/navigation/footer`).
 */
export function NavigationHub() {
  const { data, error } = useApi<{ navigation: Navigation }>("/admin/settings/navigation");
  const nav = data?.navigation;

  return (
    <>
      <PageHeader
        title="Menus & footer"
        description="Edit the global Header and Footer in a visual Page Builder layout with live responsive preview and stacked menu controls."
      />

      {error && <Notice tone="error">{error}</Notice>}

      {!nav ? (
        <Loading shape="grid" />
      ) : (
        <div className="adm-navhub">
          <article className="adm-card adm-navhub__card">
            <div className="adm-navhub__top">
              <div>
                <span className="adm-ri__kicker">GLOBAL HEADER</span>
                <h2>Header</h2>
              </div>
              <Badge tone="green">{nav.mainNav.length} top links</Badge>
            </div>
            <p className="adm-muted">
              Manage top-bar links, Services mega-menu columns, Products mega-menu cards, and popup
              buttons with live desktop, tablet, and mobile preview.
            </p>
            <ul className="adm-navhub__list" aria-label="Header menu items">
              {nav.mainNav.map((item, i) => (
                <li key={`${item.label}-${i}`}>
                  <span className="adm-navitem__num">{String(i + 1).padStart(2, "0")}</span>
                  <span>{item.label}</span>
                  <small className="adm-muted">
                    {item.popup
                      ? "Popup"
                      : item.megaMenu
                        ? `${item.megaMenu} menu`
                        : (item.href ?? "")}
                  </small>
                </li>
              ))}
            </ul>
            <div className="adm-navhub__foot">
              <span className="adm-muted">
                {nav.servicesMenu.length} Services groups · {nav.productsMenu.flat().length}{" "}
                Products
              </span>
              <Link href="/admin/navigation/header" className="adm-btn adm-btn--primary">
                Open Header Editor →
              </Link>
            </div>
          </article>

          <article className="adm-card adm-navhub__card">
            <div className="adm-navhub__top">
              <div>
                <span className="adm-ri__kicker">GLOBAL FOOTER</span>
                <h2>Footer</h2>
              </div>
              <Badge tone="blue">{nav.footer.serviceGroups.length} columns</Badge>
            </div>
            <p className="adm-muted">
              Manage footer Services columns, Products links, Our Company links, and bottom bar
              copyright &amp; contact details with live preview.
            </p>
            <ul className="adm-navhub__list" aria-label="Footer sections">
              {nav.footer.serviceGroups.map((g, i) => (
                <li key={`${g.title}-${i}`}>
                  <span className="adm-navitem__num">{String(i + 1).padStart(2, "0")}</span>
                  <span>{g.title}</span>
                  <small className="adm-muted">
                    {g.items.length + (g.links?.length ?? 0)} items
                  </small>
                </li>
              ))}
              <li>
                <span className="adm-navitem__num">
                  {String(nav.footer.serviceGroups.length + 1).padStart(2, "0")}
                </span>
                <span>Products</span>
                <small className="adm-muted">{nav.footer.productLists.flat().length} links</small>
              </li>
              <li>
                <span className="adm-navitem__num">
                  {String(nav.footer.serviceGroups.length + 2).padStart(2, "0")}
                </span>
                <span>Our Company</span>
                <small className="adm-muted">{nav.footer.companyLists.flat().length} links</small>
              </li>
            </ul>
            <div className="adm-navhub__foot">
              <span className="adm-muted">
                {nav.footer.copyrightName} · {nav.footer.email}
              </span>
              <Link href="/admin/navigation/footer" className="adm-btn adm-btn--primary">
                Open Footer Editor →
              </Link>
            </div>
          </article>
        </div>
      )}
    </>
  );
}
