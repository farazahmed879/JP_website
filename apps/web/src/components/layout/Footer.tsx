"use client";

import type { Link as NavLink, Navigation } from "@jp/schemas";
import { serviceGroupEntries } from "@jp/schemas/service-group";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type MouseEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";
import { followedPageLink } from "@/lib/pageLink";
import { slideToggle } from "@/lib/slide";

/** The theme only made the footer an accordion below this width. */
const MOBILE_QUERY = "(max-width: 1025.98px)";
const SLIDE_MS = 300;

function isMobile() {
  return window.matchMedia(MOBILE_QUERY).matches;
}

/** Slides every <ul> inside `container` (the theme toggled the lists, not their wrapper). */
function toggleLists(container: Element | null | undefined) {
  container
    ?.querySelectorAll<HTMLElement>(":scope > ul")
    .forEach((ul) => slideToggle(ul, SLIDE_MS));
}

function LinkList({ links }: { links: NavLink[] }) {
  return (
    <ul>
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href}>{l.label}</Link>
        </li>
      ))}
    </ul>
  );
}

type FooterProps = { footer: Navigation["footer"]; year: number };

/** A new key per page (or followed same-page link) starts with every list closed again. */
export function Footer(props: FooterProps) {
  const pathname = usePathname();
  const [visit, setVisit] = useState(0);
  const onClick = (e: MouseEvent) => {
    if (followedPageLink(e)?.pathname === pathname) setVisit((n) => n + 1);
  };
  return <FooterContent key={`${pathname} ${visit}`} {...props} onClick={onClick} />;
}

function FooterContent({
  footer,
  year,
  onClick,
}: FooterProps & { onClick: (e: MouseEvent) => void }) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  // Service columns: toggle .mobActive on .fotLinks and slide its list.
  const onGroupHeading = (key: string) => (e: MouseEvent<HTMLHeadingElement>) => {
    if (!isMobile()) return;
    setOpenGroups((g) => ({ ...g, [key]: !g[key] }));
    toggleLists(e.currentTarget.parentElement);
  };
  // Products / Our Company: toggle .mobActive on the heading and slide the next .fotLinks lists.
  const onAreaHeading = (key: string) => (e: MouseEvent<HTMLHeadingElement>) => {
    if (!isMobile()) return;
    setOpenGroups((g) => ({ ...g, [key]: !g[key] }));
    toggleLists(e.currentTarget.nextElementSibling);
  };

  const tel = footer.phone.replace(/[^\d+]/g, "");

  return (
    <footer className="footer" onClick={onClick}>
      <div className="container">
        <div className="row">
          <div className="col-sm-7">
            <div className="row">
              {footer.serviceGroups.map((group) => (
                <div key={group.title} className="col-sm-4">
                  <div className={cx("fotLinks", openGroups[group.title] && "mobActive")}>
                    <h4 onClick={onGroupHeading(group.title)}>
                      {group.href ? <Link href={group.href}>{group.title}</Link> : group.title}
                      <Icon name="chevron-down" />
                    </h4>
                    <ul>
                      {serviceGroupEntries(group).map((e) => (
                        <li key={`${e.label} ${e.href ?? ""}`}>
                          {e.href ? <Link href={e.href}>{e.label}</Link> : e.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="col-sm-5">
            <div className="fotBorArea">
              <h4
                className={openGroups.products ? "mobActive" : undefined}
                onClick={onAreaHeading("products")}
              >
                Products
                <Icon name="chevron-down" />
              </h4>
              <div className="fotLinks halfLi">
                {footer.productLists.map((links, i) => (
                  <LinkList key={i} links={links} />
                ))}
              </div>
              <div className="row">
                <div className="col-sm-12">
                  <h4
                    className={openGroups.company ? "mobActive" : undefined}
                    onClick={onAreaHeading("company")}
                  >
                    Our Company
                    <Icon name="chevron-down" />
                  </h4>
                  <div className="fotLinks halfLi mb-0">
                    {footer.companyLists.map((links, i) => (
                      <LinkList key={i} links={links} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <hr />
        <div className="row copySec">
          <div className="col-sm-8">
            <p>
              Copyright &copy; {year} {footer.copyrightName}. All Rights Reserved.{" "}
              <span className="jp-copy-contact">
                <a href={`tel:${tel}`}>{footer.phone}</a>{" "}
                <a href={`mailto:${footer.email}`}>{footer.email}</a>
              </span>
            </p>
          </div>
          <div className="col-sm-4"></div>
        </div>
      </div>
    </footer>
  );
}
