import type { CookieOptions, Request, Response } from "express";
import { siteOrigin } from "../env";
import { ACCESS_TTL_SECONDS, REFRESH_TTL_SECONDS } from "./tokens";

/**
 * Auth cookies. httpOnly (no JavaScript access), SameSite=Strict (not sent from other sites),
 * Secure whenever the site runs on https. The `__Host-` prefix additionally pins them to this host
 * and path "/". On a plain-http address (local development, or a server tested by IP before HTTPS
 * is set up) browsers would drop Secure cookies, so they are sent without it there.
 */
const secure = siteOrigin.startsWith("https://");
const prefix = secure ? "__Host-" : "";
export const ACCESS_COOKIE = `${prefix}jp_at`;
export const REFRESH_COOKIE = `${prefix}jp_rt`;

const base: CookieOptions = { httpOnly: true, secure, sameSite: "strict", path: "/" };

/**
 * `persistent` ("Remember me"): the refresh cookie survives a browser restart. Otherwise it is a
 * browser-session cookie, gone when the browser closes.
 */
export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
  persistent = true,
) {
  res.cookie(ACCESS_COOKIE, accessToken, { ...base, maxAge: ACCESS_TTL_SECONDS * 1000 });
  res.cookie(
    REFRESH_COOKIE,
    refreshToken,
    persistent ? { ...base, maxAge: REFRESH_TTL_SECONDS * 1000 } : base,
  );
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, base);
  res.clearCookie(REFRESH_COOKIE, base);
}

/** Minimal Cookie header parser (Express 5 has none built in). */
export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}
