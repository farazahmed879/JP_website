"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Admin API client. Calls go to /api on this origin (Next.js forwards them to Express), so the
 * httpOnly auth cookies are sent automatically and JavaScript never sees a token.
 * When the 15-minute access token has expired, the refresh token is swapped once (shared by all
 * calls in flight) and the call is retried; if that fails the user is sent to the login page.
 */

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details: Record<string, string> = {},
  ) {
    super(message);
  }
}

let refreshing: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" });
      if (res.ok) return true;
      // 409: another tab rotated the token a moment ago; its new cookie is already set.
      if (res.status === 409) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      return false;
    }
    return false;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export function goToLogin() {
  const next = window.location.pathname + window.location.search;
  // A full page load on purpose: drops every bit of client state from the ended session.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/admin/login?next=${encodeURIComponent(next)}`);
}

type Options = { method?: string; body?: unknown; signal?: AbortSignal };

async function send(path: string, { method = "GET", body, signal }: Options) {
  const isForm = body instanceof FormData;
  return fetch(`/api${path}`, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    signal,
    headers: body !== undefined && !isForm ? { "content-type": "application/json" } : undefined,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });
}

/** Raw response (for downloads); handles the session refresh like `api`. */
export async function apiRaw(path: string, options: Options = {}): Promise<Response> {
  let res = await send(path, options);
  if (res.status === 401 && !path.startsWith("/auth/login")) {
    if (await refreshSession()) res = await send(path, options);
    if (res.status === 401) {
      goToLogin();
      throw new ApiError(401, "Your session has ended. Please sign in again.");
    }
  }
  return res;
}

export async function api<T = unknown>(path: string, options: Options = {}): Promise<T> {
  const res = await apiRaw(path, options);
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => null)) as
    (T & { error?: { message?: string; details?: Record<string, string> } }) | null;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error?.message ?? `Request failed (HTTP ${res.status})`,
      data?.error?.details ?? {},
    );
  }
  return data as T;
}

/** Makes sure the session is fresh (e.g. before opening the preview in a new tab). */
export const ensureSession = () => api("/auth/me");

/** GET a path and keep the result in state. `null` path = do not load yet. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const latest = useRef(0); // ignore answers to older requests

  const load = useCallback(async () => {
    if (path === null) return;
    const id = ++latest.current;
    setLoading(true);
    try {
      const result = await api<T>(path);
      if (id === latest.current) {
        setData(result);
        setError(null);
      }
    } catch (err) {
      if (id === latest.current) setError(errorMessage(err));
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    if (path === null) return;
    const id = ++latest.current;
    api<T>(path).then(
      (result) => {
        if (id !== latest.current) return;
        setData(result);
        setError(null);
        setLoading(false);
      },
      (err: unknown) => {
        if (id !== latest.current) return;
        setError(errorMessage(err));
        setLoading(false);
      },
    );
  }, [path]);

  return { data, error, loading, reload: load, setData };
}

export function errorMessage(err: unknown) {
  if (err instanceof ApiError) {
    const first = Object.values(err.details)[0];
    return first && err.message === "Invalid data" ? first : err.message;
  }
  return "Something went wrong. Check your connection and try again.";
}
