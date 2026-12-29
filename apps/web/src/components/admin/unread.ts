"use client";

import { useEffect, useSyncExternalStore } from "react";

/** Unread entries per form, shared by the sidebar and the inbox so their numbers always agree. */
export type Unread = { contact: number; partner: number; career: number };

let counts: Unread | null = null;
const listeners = new Set<() => void>();

/** Called when the numbers change (not on every check). */
export function subscribeUnread(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/**
 * Check again. A plain fetch on purpose, not `api`: this runs in the background, so it must never
 * send someone with unsaved work to the login page or keep an idle session alive.
 */
export async function refreshUnread() {
  try {
    const res = await fetch("/api/admin/summary/unread", {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) return;
    const next = (await res.json()) as Unread;
    if (JSON.stringify(next) === JSON.stringify(counts)) return;
    counts = next;
    listeners.forEach((listener) => listener());
  } catch {
    // offline: keep the last numbers
  }
}

export function useUnread() {
  return useSyncExternalStore(
    subscribeUnread,
    () => counts,
    () => null,
  );
}

const EVERY_MS = 60_000;

/** Keeps the numbers current: now, each minute, and on coming back to the tab. */
export function useUnreadUpdates() {
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible") void refreshUnread();
    };
    check();
    const timer = setInterval(check, EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
}
