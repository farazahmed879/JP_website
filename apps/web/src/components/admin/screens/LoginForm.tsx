"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ApiError, api, errorMessage } from "../api";

/** Only return to an admin page after signing in (never to another site). */
function safeNext(next: string | null) {
  return next && next.startsWith("/admin") && !next.startsWith("/admin/login") ? next : "/admin";
}

const FEATURES = [
  {
    icon: <IconLayers />,
    title: "Pages & Publishing",
    text: "Edit every page, preview drafts with the real design and publish in one click.",
  },
  {
    icon: <IconInbox />,
    title: "Enquiries & Applications",
    text: "Contact, partner and job applications in one inbox, with CVs stored privately.",
  },
  {
    icon: <IconShield />,
    title: "Secure by Design",
    text: "Roles and permissions, account lockout, rotating sign-in tokens and a full activity log.",
  },
];

export function LoginForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email or username and password.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api("/auth/login", { method: "POST", body: { email, password, remember } });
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
    <div className="lg">
      <header className="lg-brand">
        <span className="lg-mark" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- svg logo, cropped to the mark */}
          <img src="/assets/images/jp_logo.svg" alt="" width={231} height={52} />
        </span>
        Jami Partners
      </header>

      <div className="lg-grid">
        <section className="lg-intro">
          <h1>
            Manage Your Website.
            <span>Publish With Confidence.</span>
          </h1>
          <p>
            The Jami Partners admin panel for pages, menus, media, enquiries and job applications.
          </p>
          <ul className="lg-features">
            {FEATURES.map((f) => (
              <li key={f.title}>
                <span className="lg-feature-icon" aria-hidden="true">
                  {f.icon}
                </span>
                <div>
                  <strong>{f.title}</strong>
                  <span>{f.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <form className="lg-card" onSubmit={submit} noValidate>
          <h2>Welcome Back</h2>
          <p className="lg-sub">Enter your credentials to access the admin panel.</p>

          {error && (
            <div className="lg-alert" role="alert">
              {error}
            </div>
          )}

          <label className="lg-label" htmlFor="lg-email">
            Email or username <span aria-hidden="true">*</span>
          </label>
          <div className="lg-input">
            <IconUser />
            <input
              id="lg-email"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="name@company.com or username"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <label className="lg-label" htmlFor="lg-password">
            Password <span aria-hidden="true">*</span>
          </label>
          <div className="lg-input">
            <IconLock />
            <input
              id="lg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="lg-eye"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <IconEyeOff /> : <IconEye />}
            </button>
          </div>

          <div className="lg-row">
            <label className="lg-check">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Remember me
            </label>
            <button
              type="button"
              className="lg-link"
              onClick={() => setShowHelp((s) => !s)}
              aria-expanded={showHelp}
            >
              Help me log in
            </button>
          </div>

          {showHelp && (
            <div className="lg-help">
              Forgot your password? Ask an administrator to set a new one under{" "}
              <strong>Users</strong>. After 5 wrong attempts an account is locked for 15 minutes.
              Without “Remember me” you are signed out when the browser closes.
            </div>
          )}

          <button type="submit" className="lg-submit" disabled={busy} aria-busy={busy || undefined}>
            {busy ? "Signing in…" : "Sign In"}
          </button>
        </form>
      </div>

      <footer className="lg-footer">
        © {new Date().getFullYear()} Jami Partners. All rights reserved.
      </footer>
    </div>
  );
}

// ---------- icons (inline, 20px, currentColor) ----------

const svg = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function IconUser() {
  return (
    <svg {...svg}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </svg>
  );
}
function IconLock() {
  return (
    <svg {...svg}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}
function IconEye() {
  return (
    <svg {...svg}>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function IconEyeOff() {
  return (
    <svg {...svg}>
      <path d="M3 3l18 18" />
      <path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.5 4.5-1.2" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}
function IconLayers() {
  return (
    <svg {...svg}>
      <path d="M12 3 2 8l10 5 10-5-10-5Z" />
      <path d="m2 13 10 5 10-5" />
      <path d="m2 17.5 10 5 10-5" />
    </svg>
  );
}
function IconInbox() {
  return (
    <svg {...svg}>
      <path d="M22 12h-6l-2 3h-4l-2-3H2" />
      <path d="M5.5 5h13l3.5 7v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6l3.5-7Z" />
    </svg>
  );
}
function IconShield() {
  return (
    <svg {...svg}>
      <path d="M12 3 4 6v6c0 5 3.4 8.4 8 9 4.6-.6 8-4 8-9V6l-8-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
