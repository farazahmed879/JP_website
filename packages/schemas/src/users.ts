import { z } from "zod";

/** Ordered list of supported Admin Panel user roles (used for attribution, no route restrictions). */
export const USER_ROLES = [
  "admin",
  "manager",
  "designer",
  "developer",
  "qa_engineer",
  "marketing",
] as const;

export const userRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof userRoleSchema>;

/** Includes legacy `editor` so pre-Phase-5 MongoDB records and tokens remain readable. */
export const STORED_USER_ROLES = [...USER_ROLES, "editor"] as const;
export type StoredUserRole = (typeof STORED_USER_ROLES)[number];

/** Shared human-readable labels for the 6 active roles. */
export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  manager: "Manager",
  designer: "Designer",
  developer: "Developer",
  qa_engineer: "QA Engineer",
  marketing: "Marketing",
};

/** Resolve any stored role (including legacy `editor`) into a clean display label. */
export function getUserRoleLabel(role?: string | null): string {
  if (!role) return "";
  if (role in USER_ROLE_LABELS) return USER_ROLE_LABELS[role as UserRole];
  if (role === "editor") return "Editor";
  return role;
}

export function isStoredUserRole(value: unknown): value is StoredUserRole {
  return typeof value === "string" && (STORED_USER_ROLES as readonly string[]).includes(value);
}
