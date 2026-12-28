"use client";

import type { StoredUserRole } from "@jp/schemas";
import { createContext, useContext, useEffect, useState } from "react";
import { api, errorMessage } from "./api";

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: StoredUserRole;
  active: boolean;
  lastLoginAt: string | null;
  /** Default or admin-assigned password: the shell keeps asking for a new one. */
  mustChangePassword: boolean;
};

type Session = { user: AdminUser; setUser: (user: AdminUser) => void };

const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession outside <SessionProvider>");
  return session;
}

/** Loads the signed-in user once; children render only when it is known. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ user: AdminUser }>("/auth/me")
      .then((r) => setUser(r.user))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <div className="adm-boot">{error}</div>;
  if (!user) return <div className="adm-boot" aria-busy="true" />;
  return <SessionContext.Provider value={{ user, setUser }}>{children}</SessionContext.Provider>;
}
