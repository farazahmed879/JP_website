"use client";

import type { MainNavItem, Navigation } from "@jp/schemas";
import { serviceGroupEntries } from "@jp/schemas/service-group";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";
import { followedPageLink } from "@/lib/pageLink";

type MenuName = "services" | "products";

/** Element ids the theme CSS/JS used. */
const MENU_IDS: Record<MenuName, string> = { services: "servicesMenu", products: "productMenu" };
/** Link classes that open each popup (see components/site/Popups). */
const POPUP_TRIGGERS = {
  generalForm: "generalFormBtn",
  partnerForm: "partnerFormBtn",
  JoinOurTeamForm: "JoinOurTeamBtn",
} as const;

/** The logo with its lettering level with the middle of the symbol (jp_logo.svg has it lower). */
const LOGO = "/assets/images/jp_logo-header.svg";
const ARROW = "/assets/images/slider-right-arrow.svg";
/** jQuery fadeIn/fadeOut default duration, and the theme's close delay. */
const FADE_MS = 400;
const CLOSE_DELAY_MS = 300;

const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
/** The wide menu bar on a touch screen (a tablet held sideways): nothing to hover with, so tap. */
const isTapMenuBar = () => !canHover() && window.matchMedia("(min-width: 1025px)").matches;

/**
 * Desktop hover fade for one mega-menu (the theme used jQuery fadeIn/fadeOut with a 300 ms close
 * delay). Returns inline styles: none when closed, so the theme CSS decides (and on mobile, where
 * the theme forces display:block and slides the panel in with `.active`).
 */
function useHoverFade() {
  const [state, setState] = useState<"closed" | "opening" | "open" | "closing">("closed");
  const closeTimer = useRef<number | undefined>(undefined);
  const fadeTimer = useRef<number | undefined>(undefined);

  const open = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    window.clearTimeout(fadeTimer.current);
    setState((s) => (s === "open" ? s : "opening"));
  }, []);

  const fadeOut = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    window.clearTimeout(fadeTimer.current);
    // Already closed by a click: fading out would show the invisible menu under the mouse again,
    // which counts as hovering it and reopens it.
    setState((s) => (s === "closed" ? s : "closing"));
    fadeTimer.current = window.setTimeout(() => setState("closed"), FADE_MS);
  }, []);

  const show = useCallback(() => {
    if (canHover()) open();
  }, [open]);

  const hide = useCallback(() => {
    if (!canHover()) return;
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(fadeOut, CLOSE_DELAY_MS);
  }, [fadeOut]);

  // "opening" renders at opacity 0, then the next frame fades to 1.
  useEffect(() => {
    if (state !== "opening") return;
    const id = requestAnimationFrame(() => setState("open"));
    return () => cancelAnimationFrame(id);
  }, [state]);

  useEffect(
    () => () => {
      window.clearTimeout(closeTimer.current);
      window.clearTimeout(fadeTimer.current);
    },
    [],
  );

  const style: CSSProperties | undefined =
    state === "closed"
      ? undefined
      : {
          display: "block",
          opacity: state === "open" ? 1 : 0,
          transition: `opacity ${FADE_MS}ms cubic-bezier(0.37, 0, 0.63, 1)`,
        };
  const close = useCallback(() => setState("closed"), []);
  const isOpen = state === "opening" || state === "open";
  return { style, isOpen, open, fadeOut, show, hide, close };
}

function isActive(item: MainNavItem, pathname: string) {
  if (item.megaMenu === "products") return pathname.startsWith("/products/");
  return Boolean(item.href) && item.href !== "/" && pathname.startsWith(item.href!);
}

export function Header({
  navigation,
  previewMegaMenu = null,
}: {
  navigation: Navigation;
  /** Admin Header Studio only: pins a mega-menu open in the live canvas for visual editing. */
  previewMegaMenu?: MenuName | null;
}) {
  const pathname = usePathname();
  const services = useHoverFade();
  const products = useHoverFade();
  const fades = { services, products };

  const pinnedStyle: CSSProperties = {
    display: "block",
    opacity: 1,
  };

  /** Mobile: main menu drawer open, and which full-screen sub-menu panel is open. */
  const [menuOpen, setMenuOpen] = useState(false);
  const [panel, setPanel] = useState<MenuName | null>(null);

  const closeAll = () => {
    setMenuOpen(false);
    setPanel(null);
    services.close();
    products.close();
  };

  // A navigation closes everything (the old site got this for free with full page loads). Following
  // a link closes it at once (see onClick below): the new page may take a moment, and links such as
  // /services?tab=tab2 don't change the path. This also covers the back and forward buttons.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    closeAll();
  }

  useEffect(() => {
    document.body.classList.toggle("overflow-none", menuOpen);
    return () => document.body.classList.remove("overflow-none");
  }, [menuOpen]);

  // Turning a tablet can switch to the wide menu bar, which has no close button: close the phone menu,
  // or the page would stay locked.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1025px)");
    const onChange = () => {
      if (!wide.matches) return;
      setMenuOpen(false);
      setPanel(null);
    };
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, []);

  /** Wide touch screens: the first tap on Services/Products opens its menu, the next follows the link. */
  const onMegaTap = (e: React.MouseEvent, name: MenuName) => {
    if (!isTapMenuBar()) return;
    const onLink = (e.target as Element).closest('a:not([href="#"])');
    if (fades[name].isOpen && onLink) return;
    e.preventDefault();
    e.stopPropagation();
    if (fades[name].isOpen) return fades[name].fadeOut();
    fades[name === "services" ? "products" : "services"].close();
    fades[name].open();
  };

  // ...and a tap anywhere else closes it.
  const anyOpen = services.isOpen || products.isOpen;
  const { fadeOut: fadeServices } = services;
  const { fadeOut: fadeProducts } = products;
  useEffect(() => {
    if (!anyOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!isTapMenuBar()) return;
      if ((e.target as Element).closest(".subMenu, #servicesMenu, #productMenu")) return;
      fadeServices();
      fadeProducts();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [anyOpen, fadeServices, fadeProducts]);

  const closeMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setMenuOpen(false);
  };
  const closePanels = (e: React.MouseEvent) => {
    e.preventDefault();
    setPanel(null);
  };

  return (
    <div className="jp-header-wrap" onClick={(e) => followedPageLink(e) && closeAll()}>
      <div
        id="serviceList"
        className={cx(
          "subMenu",
          (panel === "services" || previewMegaMenu === "services") && "active",
        )}
        style={previewMegaMenu === "services" ? pinnedStyle : services.style}
        onMouseEnter={services.show}
        onMouseLeave={services.hide}
      >
        <div className="container">
          <div className="row">
            <div className="col-sm-12">
              <span className="mobHeading">
                <a
                  href="#"
                  className="closeMenuBtn"
                  onClick={closePanels}
                  aria-label="Close services menu"
                >
                  X
                </a>
                <h4>Services</h4>
              </span>
              <div className="row">
                {navigation.servicesMenu.map((group, i) => (
                  <div
                    key={group.title}
                    className={i === 1 ? "col-sm-4 pl-0 pr-0 mobMenuAdjust" : "col-sm-4"}
                  >
                    <div className="topMenu">
                      <h4>
                        {/* No href: the column's page is hidden, so the heading is plain text. */}
                        {group.href ? (
                          <Link href={group.href}>
                            {group.title}
                            {/* eslint-disable-next-line @next/next/no-img-element -- tiny decorative svg */}
                            <img src={ARROW} width={12} height={12} alt="" />
                          </Link>
                        ) : (
                          group.title
                        )}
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
          </div>
        </div>
      </div>

      <div
        id="productList"
        className={cx(
          "subMenu",
          (panel === "products" || previewMegaMenu === "products") && "active",
        )}
        style={previewMegaMenu === "products" ? pinnedStyle : products.style}
        onMouseEnter={products.show}
        onMouseLeave={products.hide}
      >
        <div className="container">
          <div className="row">
            <div className="col-sm-12">
              <span className="mobHeading">
                <a
                  href="#"
                  className="closeMenuBtn"
                  onClick={closePanels}
                  aria-label="Close products menu"
                >
                  X
                </a>
                <h4>Products</h4>
              </span>
              <div className="row">
                {navigation.productsMenu.map((column, c) => (
                  <div key={c} className="col-sm-4">
                    {column.map((product) =>
                      product.hidden ? (
                        <div key={product.title} className="productDropdownList d-none">
                          <a>
                            <h4>
                              {product.title}
                              {/* eslint-disable-next-line @next/next/no-img-element -- tiny decorative svg */}
                              <img src={ARROW} width={12} height={12} alt="" className="d-none" />
                            </h4>
                            <p>{product.summary}</p>
                          </a>
                        </div>
                      ) : (
                        <div key={product.title} className="productDropdownList topList">
                          <Link href={product.href ?? "#"}>
                            <h4>
                              {product.title}
                              {/* eslint-disable-next-line @next/next/no-img-element -- tiny decorative svg */}
                              <img src={ARROW} width={12} height={12} alt="" />
                            </h4>
                            <p>{product.summary}</p>
                          </Link>
                        </div>
                      ),
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <header className="header">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-sm-3">
              <div className="logo">
                <Link href="/" aria-label="Jami Partners - Home">
                  {/* eslint-disable-next-line @next/next/no-img-element -- svg logo */}
                  <img src={LOGO} alt="" width={230} height={52} />
                </Link>
              </div>

              <div
                id="nav-icon4"
                className={menuOpen ? "open" : undefined}
                role="button"
                tabIndex={0}
                aria-label="Menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setMenuOpen((o) => !o);
                  }
                }}
              >
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
            <div className="col-9">
              <nav className={cx("mainMenu", menuOpen && "openMenu")} aria-label="Main">
                <div className="mobLogo">
                  <Link href="/">
                    {/* eslint-disable-next-line @next/next/no-img-element -- svg logo */}
                    <img src={LOGO} alt="Jami Partners" />
                  </Link>
                  <a href="#" className="closeMenu" onClick={closeMenu} aria-label="Close menu">
                    X
                  </a>
                </div>
                <ul>
                  {navigation.mainNav.map((item) => {
                    const fade = item.megaMenu ? fades[item.megaMenu] : null;
                    return (
                      <li
                        key={item.label}
                        id={item.megaMenu ? MENU_IDS[item.megaMenu] : undefined}
                        className={isActive(item, pathname) ? "active" : undefined}
                        onMouseEnter={fade?.show}
                        onMouseLeave={fade?.hide}
                        onClickCapture={
                          item.megaMenu ? (e) => onMegaTap(e, item.megaMenu!) : undefined
                        }
                      >
                        {item.megaMenu && (
                          <>
                            <Icon
                              name="chevron-down"
                              onClick={() => setPanel(item.megaMenu!)}
                            />{" "}
                          </>
                        )}
                        {item.popup ? (
                          <a
                            href="#"
                            className={POPUP_TRIGGERS[item.popup]}
                            data-form-category={
                              item.popup === "partnerForm"
                                ? "partnership"
                                : item.popup === "JoinOurTeamForm"
                                  ? "careers"
                                  : "general_enquiry"
                            }
                            data-form-name={
                              item.popup === "partnerForm"
                                ? "Home Page (Become a partner)"
                                : item.popup === "JoinOurTeamForm"
                                  ? "Home Page (Join the team)"
                                  : "Header (Get in Touch Form)"
                            }
                          >
                            {item.label}
                          </a>
                        ) : item.href ? (
                          <Link href={item.href}>{item.label}</Link>
                        ) : (
                          // No page of its own: in the phone menu the name opens its panel, like the arrow.
                          <a
                            href="#"
                            className="jp-menu-opener"
                            onClick={(e) => {
                              e.preventDefault();
                              if (menuOpen && item.megaMenu) setPanel(item.megaMenu);
                            }}
                          >
                            {item.label}
                          </a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </header>
    </div>
  );
}
