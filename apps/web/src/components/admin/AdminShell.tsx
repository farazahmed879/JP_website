"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cx } from "@/lib/cx";
import { api } from "./api";
import { SessionProvider, useSession } from "./session";
import { ToastProvider } from "./ui";

type NavItem = { href: string; label: string; adminOnly?: boolean };

const NAV: { title: string; items: NavItem[] }[] = [
  { title: "", items: [{ href: "/admin", label: "Dashboard" }] },
  {
    title: "Content",
    items: [
      { href: "/admin/pages", label: "Pages" },
      { href: "/admin/navigation", label: "Menus & footer" },
      { href: "/admin/case-studies", label: "Case studies" },
      { href: "/admin/client-logos", label: "Client logos" },
      { href: "/admin/media", label: "Media library" },
    ],
  },
  {
    title: "Inbox",
    items: [
      { href: "/admin/leads", label: "Enquiries" },
      { href: "/admin/careers", label: "Job applications" },
    ],
  },
  {
    title: "Settings",
    items: [
      { href: "/admin/redirects", label: "Redirects" },
      { href: "/admin/users", label: "Users", adminOnly: true },
      { href: "/admin/activity", label: "Activity log", adminOnly: true },
      { href: "/admin/account", label: "My account" },
    ],
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ToastProvider>
        <Frame>{children}</Frame>
      </ToastProvider>
    </SessionProvider>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const isActive = (href: string) =>
    href === "/admin"
      ? pathname === "/admin"
      : pathname === href || pathname.startsWith(href + "/");

  async function signOut() {
    setLeaving(true);
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    // Full page load on purpose: nothing from the session stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/admin/login");
  }

  return (
    <div className="adm-app">
      <aside className={cx("adm-sidebar", menuOpen && "is-open")}>
        <div className="adm-brand">
          <Link href="/admin" onClick={() => setMenuOpen(false)}>
            Jami Partners <span>Admin</span>
          </Link>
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
          {NAV.map((group) => {
            const items = group.items.filter((i) => !i.adminOnly || user.role === "admin");
            if (!items.length) return null;
            return (
              <div key={group.title} className="adm-navgroup">
                {group.title && <p>{group.title}</p>}
                <ul>
                  {items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={isActive(item.href) ? "page" : undefined}
                        onClick={() => setMenuOpen(false)}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
        <div className="adm-userbox">
          <div>
            <strong>{user.name}</strong>
            <span>
              {user.email} · {user.role}
            </span>
          </div>
          <div className="adm-userbox__links">
            <a href="/" target="_blank" rel="noopener">
              View site ↗
            </a>
            <button type="button" onClick={signOut} disabled={leaving}>
              Sign out
            </button>
          </div>
        </div>
      </aside>
      <main className="adm-main">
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
