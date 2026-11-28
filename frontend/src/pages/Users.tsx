import { KeyRound, Loader2, Pencil, Plus, Search, ShieldOff, Trash2, UserCheck } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PageHeader } from "@/components/PageHeader";
import { RoleBadge, StatusBadge } from "@/components/RoleBadge";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/States";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Role, User } from "@/lib/types";
import { formatDate, initials } from "@/lib/utils";

const ROLES: Role[] = ["ADMIN", "AUDITOR", "TECHNICIAN"];

interface UserForm {
  full_name: string;
  username: string;
  email: string;
  role: Role;
  password: string;
}

const EMPTY_FORM: UserForm = {
  full_name: "",
  username: "",
  email: "",
  role: "TECHNICIAN",
  password: "",
};

function UserDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: User | null;
  onSaved: () => void;
}) {
  const { success } = useToast();
  const [form, setForm] = useState<UserForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      editing
        ? {
            full_name: editing.full_name,
            username: editing.username,
            email: editing.email,
            role: editing.role,
            password: "",
          }
        : EMPTY_FORM,
    );
    setErrors({});
    setMessage("");
  }, [open, editing]);

  function update<K extends keyof UserForm>(key: K, value: UserForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.full_name.trim()) nextErrors.full_name = "Full name is required.";
    if (!form.username.trim()) nextErrors.username = "Username is required.";
    if (!form.email.trim()) nextErrors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = "Enter a valid email.";
    if (!editing && form.password.length < 8) nextErrors.password = "Use at least 8 characters.";
    if (editing && form.password && form.password.length < 8)
      nextErrors.password = "Use at least 8 characters.";
    setErrors(nextErrors);
    setMessage("");
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        full_name: form.full_name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        role: form.role,
      };
      if (form.password) payload.password = form.password;
      if (editing) {
        await api.patch(`/users/${editing.id}/`, payload);
        success(`Updated ${form.username}.`);
      } else {
        await api.post("/users/", payload);
        success(`Created ${form.username}.`);
      }
      onOpenChange(false);
      onSaved();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.errors);
        setMessage(err.message);
      } else {
        setMessage("Unable to save the user.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${editing.username}` : "Create user"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Update account details and role assignment."
              : "New accounts can sign in immediately with the password you set."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="full_name">Full name</Label>
              <Input
                id="full_name"
                value={form.full_name}
                onChange={(event) => update("full_name", event.target.value)}
                placeholder="Amara Okafor"
              />
              {errors.full_name && <p className="text-[11px] text-red-600">{errors.full_name}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={form.username}
                onChange={(event) => update("username", event.target.value)}
                placeholder="a.okafor"
              />
              {errors.username && <p className="text-[11px] text-red-600">{errors.username}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder="name@warehouse.io"
              />
              {errors.email && <p className="text-[11px] text-red-600">{errors.email}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={form.role} onValueChange={(value) => update("role", value as Role)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {role.charAt(0) + role.slice(1).toLowerCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.role && <p className="text-[11px] text-red-600">{errors.role}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">
                {editing ? "New password (optional)" : "Password"}
              </Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => update("password", event.target.value)}
                placeholder={editing ? "Leave blank to keep current" : "Minimum 8 characters"}
              />
              {errors.password && <p className="text-[11px] text-red-600">{errors.password}</p>}
            </div>
          </div>

          {message && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {message}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? "Save changes" : "Create user"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Users() {
  const { user: currentUser } = useAuth();
  const { success, error: toastError } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | Role>("ALL");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [resetUser, setResetUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetSaving, setResetSaving] = useState(false);
  const [confirmUser, setConfirmUser] = useState<User | null>(null);
  const [confirmAction, setConfirmAction] = useState<"delete" | "toggle">("delete");
  const [confirmLoading, setConfirmLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (roleFilter !== "ALL") params.set("role", roleFilter);
      const query = params.toString();
      const data = await api.get<User[]>(`/users/${query ? `?${query}` : ""}`);
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function handleResetPassword() {
    if (!resetUser) return;
    setResetError("");
    if (newPassword.length < 8) {
      setResetError("Password must be at least 8 characters.");
      return;
    }
    setResetSaving(true);
    try {
      await api.post(`/users/${resetUser.id}/set-password/`, { new_password: newPassword });
      success(`Password reset for ${resetUser.username}.`);
      setResetUser(null);
      setNewPassword("");
    } catch (err) {
      setResetError(err instanceof ApiError ? err.message : "Unable to reset the password.");
    } finally {
      setResetSaving(false);
    }
  }

  async function handleConfirmedAction() {
    if (!confirmUser) return;
    setConfirmLoading(true);
    try {
      if (confirmAction === "delete") {
        await api.delete(`/users/${confirmUser.id}/`);
        success(`${confirmUser.username} no longer has access.`);
      } else {
        const updated = await api.post<User>(`/users/${confirmUser.id}/toggle-active/`);
        success(`${updated.username} is now ${updated.is_active ? "active" : "deactivated"}.`);
      }
      setConfirmUser(null);
      await load();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setConfirmLoading(false);
    }
  }

  const counts = {
    total: users.length,
    admins: users.filter((user) => user.role === "ADMIN").length,
    auditors: users.filter((user) => user.role === "AUDITOR").length,
    technicians: users.filter((user) => user.role === "TECHNICIAN").length,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User management"
        description="Create accounts, assign roles and control who can access the warehouse system."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Create user
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "All users", value: counts.total },
          { label: "Admins", value: counts.admins },
          { label: "Auditors", value: counts.auditors },
          { label: "Technicians", value: counts.technicians },
        ].map((item) => (
          <div key={item.label} className="card-surface px-4 py-3">
            <p className="text-[11px] font-medium text-ink-muted">{item.label}</p>
            <p className="mt-0.5 text-lg font-semibold text-ink">{item.value}</p>
          </div>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <Input
              className="pl-9"
              placeholder="Search by name, username or email…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              value={roleFilter}
              onValueChange={(value) => setRoleFilter(value as "ALL" | Role)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All roles</SelectItem>
                {ROLES.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role.charAt(0) + role.slice(1).toLowerCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : loading ? (
          <TableSkeleton rows={5} columns={5} />
        ) : users.length === 0 ? (
          <EmptyState
            title="No users match your filters"
            description="Try a different search term or create a new account."
            action={
              <Button size="sm" variant="secondary" onClick={() => { setSearch(""); setRoleFilter("ALL"); }}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            {/* Mobile User Cards (< md) */}
            <div className="divide-y divide-border/70 md:hidden">
              {users.map((user) => {
                const isSelf = user.id === currentUser?.id;
                return (
                  <div key={user.id} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-700">
                          {initials(user.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-ink">
                            {user.name} {isSelf && <span className="text-ink-muted">(you)</span>}
                          </p>
                          <p className="truncate text-[11px] text-ink-muted">{user.email}</p>
                        </div>
                      </div>
                      <StatusBadge active={user.is_active} />
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1">
                      <div className="flex items-center gap-2">
                        <RoleBadge role={user.role} />
                        <span className="font-mono text-[11px] text-ink-muted">@{user.username}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditing(user);
                            setDialogOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setResetUser(user);
                            setNewPassword("");
                            setResetError("");
                          }}
                        >
                          <KeyRound className="h-3.5 w-3.5" /> Reset
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (>= md) */}
            <div className="hidden md:block overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wide text-ink-muted">
                    <th className="px-4 py-3 font-semibold">User</th>
                    <th className="px-4 py-3 font-semibold">Username</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Created</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const isSelf = user.id === currentUser?.id;
                    return (
                      <tr key={user.id} className="border-b border-border/70 last:border-0 hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-700">
                              {initials(user.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-ink">
                                {user.name} {isSelf && <span className="text-ink-muted">(you)</span>}
                              </p>
                              <p className="truncate text-[11px] text-ink-muted">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-ink-soft">{user.username}</td>
                        <td className="px-4 py-3"><RoleBadge role={user.role} /></td>
                        <td className="px-4 py-3"><StatusBadge active={user.is_active} /></td>
                        <td className="px-4 py-3 text-xs text-ink-muted">{formatDate(user.date_joined)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Edit user"
                              onClick={() => {
                                setEditing(user);
                                setDialogOpen(true);
                              }}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Reset password"
                              onClick={() => {
                                setResetUser(user);
                                setNewPassword("");
                                setResetError("");
                              }}
                            >
                              <KeyRound className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title={user.is_active ? "Deactivate access" : "Activate access"}
                              disabled={isSelf}
                              onClick={() => {
                                setConfirmUser(user);
                                setConfirmAction("toggle");
                              }}
                            >
                              {user.is_active ? (
                                <ShieldOff className="h-4 w-4" />
                              ) : (
                                <UserCheck className="h-4 w-4" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Remove access"
                              className="text-red-600 hover:bg-red-50 hover:text-red-700"
                              disabled={isSelf}
                              onClick={() => {
                                setConfirmUser(user);
                                setConfirmAction("delete");
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      <UserDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSaved={() => void load()}
      />

      <Dialog
        open={!!resetUser}
        onOpenChange={(open) => {
          if (!open) setResetUser(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset password</DialogTitle>
            <DialogDescription>
              Set a new password for {resetUser?.username}. Their existing sessions will be signed out.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="new-password">New password</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Minimum 8 characters"
            />
            {resetError && <p className="text-[11px] text-red-600">{resetError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetUser(null)}>
              Cancel
            </Button>
            <Button onClick={() => void handleResetPassword()} disabled={resetSaving}>
              {resetSaving && <Loader2 className="h-4 w-4 animate-spin" />} Reset password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirmUser}
        onOpenChange={(open) => !open && setConfirmUser(null)}
        title={confirmAction === "delete" ? "Remove user access?" : "Change account status?"}
        description={
          confirmAction === "delete"
            ? `This permanently removes ${confirmUser?.username}'s account. This action cannot be undone.`
            : confirmUser?.is_active
              ? `Deactivate ${confirmUser?.username}? They will be signed out and unable to log in until reactivated.`
              : `Reactivate ${confirmUser?.username}? They will be able to sign in again.`
        }
        confirmLabel={
          confirmAction === "delete"
            ? "Remove access"
            : confirmUser?.is_active
              ? "Deactivate"
              : "Activate"
        }
        destructive={confirmAction === "delete" || !!confirmUser?.is_active}
        loading={confirmLoading}
        onConfirm={() => void handleConfirmedAction()}
      />
    </div>
  );
}
