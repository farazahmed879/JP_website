"use client";

import { getUserRoleLabel } from "@jp/schemas";
import { useState } from "react";
import { ApiError, api, errorMessage } from "../api";
import { useSession } from "../session";
import { Button, Notice, PageHeader, TextInput, formatDate, useToast } from "../ui";

export function Account() {
  const { user, setUser } = useSession();
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (next !== repeat) {
      setErrors({ repeat: "The two new passwords are different." });
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      await api("/auth/password", {
        method: "POST",
        body: { currentPassword: current, newPassword: next },
      });
      toast("success", "Password changed. Other devices have been signed out.");
      setUser({ ...user, mustChangePassword: false }); // hides the default-password warning
      setCurrent("");
      setNext("");
      setRepeat("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrors(err.details);
      else toast("error", errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="My account" />
      <div className="adm-grid2">
        <section className="adm-card">
          <h2>Details</h2>
          <dl className="adm-dl">
            <dt>Name</dt>
            <dd>{user.name}</dd>
            <dt>Email</dt>
            <dd>{user.email}</dd>
            <dt>Role</dt>
            <dd>{getUserRoleLabel(user.role)}</dd>
            <dt>Last sign-in</dt>
            <dd>{formatDate(user.lastLoginAt)}</dd>
          </dl>
          <Notice>To change your name or email, ask an admin.</Notice>
        </section>
        <form className="adm-card" onSubmit={submit} noValidate>
          <h2>Change password</h2>
          <TextInput
            label="Current password"
            type="password"
            autoComplete="current-password"
            value={current}
            error={errors.currentPassword}
            onValue={setCurrent}
          />
          <TextInput
            label="New password"
            type="password"
            autoComplete="new-password"
            hint="At least 12 characters. A short sentence is easy to remember and hard to guess."
            value={next}
            error={errors.newPassword}
            onValue={setNext}
          />
          <TextInput
            label="New password again"
            type="password"
            autoComplete="new-password"
            value={repeat}
            error={errors.repeat}
            onValue={setRepeat}
          />
          <Button type="submit" variant="primary" busy={busy} disabled={!current || !next}>
            Change password
          </Button>
        </form>
      </div>
    </>
  );
}
