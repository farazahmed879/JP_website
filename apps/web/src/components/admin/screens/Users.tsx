"use client";

import { USER_ROLES, USER_ROLE_LABELS, getUserRoleLabel, type UserRole } from "@jp/schemas";
import { useState } from "react";
import { ApiError, api, errorMessage, useApi } from "../api";
import { type AdminUser, useSession } from "../session";
import {
  Badge,
  Button,
  Field,
  Loading,
  Modal,
  Notice,
  PageHeader,
  TextInput,
  formatDate,
  useToast,
  confirmDialog,
} from "../ui";

type Form =
  | { mode: "create"; name: string; email: string; role: UserRole; password: string }
  | { mode: "edit"; user: AdminUser; name: string; role: UserRole; active: boolean }
  | { mode: "password"; user: AdminUser; password: string };

function normalizeSelectableRole(role: string): UserRole {
  return (USER_ROLES as readonly string[]).includes(role) ? (role as UserRole) : "manager";
}

function roleBadgeTone(role: string): "green" | "blue" | "amber" | "neutral" {
  switch (role) {
    case "admin":
      return "green";
    case "manager":
    case "marketing":
      return "blue";
    case "designer":
    case "qa_engineer":
      return "amber";
    default:
      return "neutral";
  }
}

/** A strong random password the admin can hand over (the user changes it after signing in). */
function generatePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export function Users() {
  const { user: me } = useSession();
  const toast = useToast();
  const { data, error, reload } = useApi<{ users: AdminUser[] }>("/admin/users");
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const open = (f: Form) => {
    setErrors({});
    setForm(f);
  };

  async function submit() {
    if (!form) return;
    setBusy(true);
    try {
      if (form.mode === "create") {
        const { mode: _m, ...body } = form;
        await api("/admin/users", { method: "POST", body });
        toast("success", `${form.name} can now sign in. Share the password with them securely.`);
      } else if (form.mode === "edit") {
        await api(`/admin/users/${form.user.id}`, {
          method: "PATCH",
          body: { name: form.name, role: form.role, active: form.active },
        });
        toast("success", "User updated.");
      } else {
        await api(`/admin/users/${form.user.id}/password`, {
          method: "POST",
          body: { password: form.password },
        });
        toast("success", "Password set. They have been signed out everywhere.");
      }
      setForm(null);
      await reload();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && form.mode === "create")
        setErrors({ email: "A user with this email already exists." });
      else if (err instanceof ApiError && err.status === 400) setErrors(err.details);
      else toast("error", errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(u: AdminUser) {
    if (
      !(await confirmDialog({
        title: `Delete ${u.name}?`,
        message: `${u.email} loses access and is signed out immediately.`,
        confirmLabel: "Delete user",
        tone: "danger",
      }))
    )
      return;
    try {
      await api(`/admin/users/${u.id}`, { method: "DELETE" });
      toast("success", "User deleted.");
      await reload();
    } catch (err) {
      toast("error", errorMessage(err));
    }
  }

  return (
    <>
      <PageHeader
        title="Users"
        description="Manage team accounts. All roles have full Admin Panel access and are recorded on every change in the Activity log."
        actions={
          <Button
            variant="primary"
            onClick={() =>
              open({
                mode: "create",
                name: "",
                email: "",
                role: "admin",
                password: generatePassword(),
              })
            }
          >
            + Add user
          </Button>
        }
      />
      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading shape="table" />
      ) : (
        <div className="adm-card adm-card--flush">
          <table className="adm-table adm-table--rows">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Last sign-in</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td>
                    {u.name} {u.id === me.id && <Badge tone="blue">You</Badge>}
                    {!u.active && <Badge tone="red">Disabled</Badge>}
                  </td>
                  <td className="adm-muted">{u.email}</td>
                  <td>
                    <Badge tone={roleBadgeTone(u.role)}>{getUserRoleLabel(u.role)}</Badge>
                  </td>
                  <td className="adm-muted adm-nowrap">{formatDate(u.lastLoginAt)}</td>
                  <td className="adm-right adm-nowrap">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        open({
                          mode: "edit",
                          user: u,
                          name: u.name,
                          role: normalizeSelectableRole(u.role),
                          active: u.active,
                        })
                      }
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        open({ mode: "password", user: u, password: generatePassword() })
                      }
                    >
                      Set password
                    </Button>
                    {u.id !== me.id && (
                      <Button size="sm" variant="ghost" onClick={() => remove(u)}>
                        Delete
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={form !== null}
        onClose={() => setForm(null)}
        title={
          form?.mode === "create"
            ? "Add user"
            : form?.mode === "edit"
              ? `Edit ${form.user.name}`
              : `New password for ${form?.user.name ?? ""}`
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setForm(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={submit} busy={busy}>
              Save
            </Button>
          </>
        }
      >
        {form?.mode === "create" && (
          <>
            <TextInput
              label="Name"
              value={form.name}
              error={errors.name}
              onValue={(name) => setForm({ ...form, name })}
            />
            <TextInput
              label="Email or username"
              value={form.email}
              error={errors.email}
              onValue={(email) => setForm({ ...form, email })}
            />
            <RoleSelect value={form.role} onChange={(role) => setForm({ ...form, role })} />
            <PasswordField
              value={form.password}
              error={errors.password}
              onChange={(password) => setForm({ ...form, password })}
            />
          </>
        )}
        {form?.mode === "edit" && (
          <>
            <TextInput
              label="Name"
              value={form.name}
              error={errors.name}
              onValue={(name) => setForm({ ...form, name })}
            />
            <RoleSelect value={form.role} onChange={(role) => setForm({ ...form, role })} />
            <div className="adm-field adm-check">
              <label>
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />{" "}
                Can sign in
              </label>
            </div>
            <p className="adm-hint">
              Changing the role or disabling the account signs them out everywhere.
            </p>
          </>
        )}
        {form?.mode === "password" && (
          <>
            <PasswordField
              value={form.password}
              error={errors.password}
              onChange={(password) => setForm({ ...form, password })}
            />
            <p className="adm-hint">
              They will be signed out everywhere and need this password to sign in again.
            </p>
          </>
        )}
      </Modal>
    </>
  );
}

function RoleSelect({ value, onChange }: { value: UserRole; onChange: (role: UserRole) => void }) {
  return (
    <Field label="User Type / Role" htmlFor="user-role">
      <select
        id="user-role"
        className="adm-input"
        value={value}
        onChange={(e) => onChange(e.target.value as UserRole)}
      >
        {USER_ROLES.map((r) => (
          <option key={r} value={r}>
            {USER_ROLE_LABELS[r]}
          </option>
        ))}
      </select>
    </Field>
  );
}

function PasswordField({
  value,
  error,
  onChange,
}: {
  value: string;
  error?: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="adm-inline adm-inline--end">
      <TextInput
        label="Password"
        value={value}
        error={error}
        onValue={onChange}
        autoComplete="new-password"
        hint="At least 12 characters. Copy it now; it is not shown again."
      />
      <Button size="sm" onClick={() => onChange(generatePassword())}>
        Generate
      </Button>
    </div>
  );
}
