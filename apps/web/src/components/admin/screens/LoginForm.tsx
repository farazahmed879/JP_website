"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ApiError, api, errorMessage } from "../api";
import { Button, Notice, TextInput } from "../ui";

/** Only return to an admin page after signing in (never to another site). */
function safeNext(next: string | null) {
  return next && next.startsWith("/admin") && !next.startsWith("/admin/login") ? next : "/admin";
}

export function LoginForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/auth/login", { method: "POST", body: { email, password } });
      window.location.assign(safeNext(params.get("next")));
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 429
          ? "Too many attempts. Please wait a few minutes and try again."
          : errorMessage(err),
      );
      setBusy(false);
    }
  }

  return (
    <form className="adm-card adm-login__card" onSubmit={submit} noValidate>
      <h1>
        Jami Partners <span>Admin</span>
      </h1>
      <p className="adm-hint">Sign in to edit the website.</p>
      {error && <Notice tone="error">{error}</Notice>}
      <TextInput
        label="Email"
        type="email"
        autoComplete="username"
        required
        value={email}
        onValue={setEmail}
        autoFocus
      />
      <TextInput
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onValue={setPassword}
      />
      <Button type="submit" variant="primary" busy={busy} className="adm-btn--block">
        {busy ? "Signing in…" : "Sign in"}
      </Button>
      <p className="adm-hint adm-center">
        After 5 wrong passwords the account is locked for 15 minutes.
      </p>
    </form>
  );
}
