import { createHash, randomBytes } from "node:crypto";
import { isStoredUserRole, type StoredUserRole } from "@jp/schemas";
import { SignJWT, jwtVerify } from "jose";
import { env } from "../env";

export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;
/** Session length without "Remember me": also ends when the browser is closed. */
export const SHORT_SESSION_SECONDS = 12 * 60 * 60;

const key = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const ISSUER = "jp-api";
const AUDIENCE = "jp-admin";

export type Role = StoredUserRole;
export type AccessClaims = { sub: string; role: Role; sid: string };

/** Short-lived access token (HS256 JWT). `sid` ties it to a session so logout revokes it. */
export function signAccessToken(claims: AccessClaims) {
  return new SignJWT({ role: claims.role, sid: claims.sid })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(key);
}

export async function verifyAccessToken(token: string): Promise<AccessClaims | null> {
  try {
    const { payload } = await jwtVerify(token, key, {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ["HS256"],
    });
    if (typeof payload.sub !== "string" || typeof payload.sid !== "string") return null;
    if (!isStoredUserRole(payload.role)) return null;
    return { sub: payload.sub, role: payload.role, sid: payload.sid };
  } catch {
    return null;
  }
}

/** Refresh tokens are random, opaque and stored only as a SHA-256 hash. */
export function newRefreshToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
