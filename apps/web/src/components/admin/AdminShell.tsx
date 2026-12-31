"use client";

import { getUserRoleLabel } from "@jp/schemas";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { api } from "./api";
import { Icon, type IconName } from "./icons";
import { SessionProvider, useSession } from "./session";
import { DialogHost, ToastProvider, confirmLeave } from "./ui";
import { useUnread, useUnreadUpdates } from "./unread";

type NavItem = { href: string; label: string; icon: IconName };

const NAV: { title: string; items: NavItem[] }[] = [
  { title: "", items: [{ href: "/admin", label: "Dashboard", icon: "dashboard" }] },
  {
    title: "Content",
    items: [
      { href: "/admin/pages", label: "Pages", icon: "pages" },
      { href: "/admin/navigation", label: "Menus & footer", icon: "menus" },
      { href: "/admin/media", label: "Media library", icon: "media" },
    ],
  },
  {
    title: "Inbox",
    items: [
      { href: "/admin/leads", label: "Enquiries", icon: "inbox" },
      { href: "/admin/careers", label: "Job applications", icon: "careers" },
    ],
  },
  {
    title: "Marketing & SEO",
    items: [
      { href: "/admin/marketing/analytics", label: "Analytics & Heatmaps", icon: "analytics" },
      { href: "/admin/marketing/seo", label: "SEO & Indexing", icon: "seo" },
      { href: "/admin/marketing/forms", label: "Forms", icon: "forms" },
      { href: "/admin/redirects", label: "Redirects", icon: "redirects" },
      { href: "/admin/marketing/tracking", label: "Tracking & Verification", icon: "tracking" },
    ],
  },
  {
    title: "Settings",
    items: [
      { href: "/admin/users", label: "Users", icon: "users" },
      { href: "/admin/activity", label: "Activity log", icon: "activity" },
      { href: "/admin/account", label: "My account", icon: "account" },
    ],
  },
];

/** Desktop sidebar: full width or a narrow icon strip. The choice is kept in this browser. */
const COLLAPSED_KEY = "jp-admin-sidebar-collapsed";

function readCollapsed() {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(COLLAPSED_KEY) === "1";
  } catch {
    return false; // storage blocked
  }
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ToastProvider>
        <Frame>{children}</Frame>
        <DialogHost />
      </ToastProvider>
    </SessionProvider>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  useUnreadUpdates();
  const unread = useUnread();
  const badges: Record<string, number> = unread
    ? {
        "/admin/leads": unread.contact + unread.partner + unread.career, // lists every form
        "/admin/careers": unread.career,
      }
    : {};
  const [leaving, setLeaving] = useState(false);
  // The shell renders only in the browser (after the session is known), so storage can be read here.
  const [savedCollapsed, setCollapsed] = useState(readCollapsed);
  // The page editor needs the width, so there the sidebar starts as the icon strip. Opening it
  // there lasts for this visit only and does not change the choice kept for the other screens.
  const [studioExpanded, setStudioExpanded] = useState(false);
  const isStudio =
    pathname === "/admin/pages/edit" ||
    pathname === "/admin/navigation" ||
    pathname === "/admin/navigation/header" ||
    pathname === "/admin/navigation/footer" ||
    pathname === "/admin/marketing/forms";
  const collapsed = isStudio ? !studioExpanded : savedCollapsed;
  const isStudioRef = useRef(isStudio);
  useEffect(() => {
    isStudioRef.current = isStudio;
  }, [isStudio]);

  function toggleCollapsed() {
    if (isStudioRef.current) {
      setStudioExpanded((e) => !e);
      return;
    }
    setCollapsed((c) => {
      try {
        window.localStorage.setItem(COLLAPSED_KEY, c ? "0" : "1");
      } catch {
        // storage blocked: the choice lasts for this visit only
      }
      return !c;
    });
  }

  // Ctrl+B / Cmd+B toggles the sidebar (not while typing in a field).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "b")
        return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      toggleCollapsed();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) =>
    href === "/admin"
      ? pathname === "/admin"
      : pathname === href || pathname.startsWith(href + "/");

  async function signOut() {
    if (!(await confirmLeave({ fullPageLoad: true }))) return;
    setLeaving(true);
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    // Full page load on purpose: nothing from the session stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/admin/login");
  }

  return (
    <div className={cx("adm-app", collapsed && "is-collapsed", isStudio && "adm-app--studio")}>
      <aside className={cx("adm-sidebar", menuOpen && "is-open")}>
        <div className="adm-brand">
          <Link href="/admin" onClick={() => setMenuOpen(false)} title="Jami Partners Admin">
            <span className="adm-brand__full">
              Jami Partners <span>Admin</span>
            </span>
            <span className="adm-brand__short" aria-hidden="true">
              JP
            </span>
          </Link>
          <button
            type="button"
            className="adm-iconbtn adm-collapse-toggle"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={`${collapsed ? "Expand" : "Collapse"} sidebar (Ctrl+B)`}
            onClick={toggleCollapsed}
          >
            <Icon name={collapsed ? "expand" : "collapse"} />
          </button>
          <button
            type="button"
            className="adm-iconbtn adm-menu-toggle"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            ☰
          </button>
        </div>
        <nav aria-label="Admin">
          {NAV.map((group) => (
            <div key={group.title} className="adm-navgroup">
              {group.title && <p>{group.title}</p>}
              <ul>
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon name={item.icon} />
                      <span className="adm-nav__label">{item.label}</span>
                      {Boolean(badges[item.href]) && (
                        <span className="adm-nav__badge">
                          {badges[item.href]! > 99 ? "99+" : badges[item.href]}
                          <span className="adm-sr"> unread</span>
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="adm-userbox">
          <div
            className="adm-userbox__who"
            title={`${user.name} · ${user.email} · ${getUserRoleLabel(user.role)}`}
          >
            <span className="adm-avatar" aria-hidden="true">
              {user.name.trim().charAt(0).toUpperCase() || "?"}
            </span>
            <div className="adm-userbox__text">
              <div className="adm-userbox__namerow">
                <strong>{user.name}</strong>
                <span className="adm-userbox__role">{getUserRoleLabel(user.role)}</span>
              </div>
              <span>{user.email}</span>
            </div>
          </div>
          <div className="adm-userbox__links">
            <a href="/" target="_blank" rel="noopener" title="View site">
              <Icon name="external" />
              <span className="adm-nav__label">View site</span>
            </a>
            <button type="button" onClick={signOut} disabled={leaving} title="Sign out">
              <Icon name="logout" />
              <span className="adm-nav__label">Sign out</span>
            </button>
          </div>
        </div>
      </aside>
      <main className={cx("adm-main", isStudio && "adm-main--studio")}>
        {user.mustChangePassword && (
          <div className="adm-pwwarn" role="alert">
            <span className="adm-pwwarn__dot" aria-hidden="true" />
            <span className="adm-pwwarn__text">
              <strong>You are using a default password.</strong> Anyone who knows it can sign in as
              you. Change it now.
            </span>
            {pathname !== "/admin/account" && <Link href="/admin/account">Change password →</Link>}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
