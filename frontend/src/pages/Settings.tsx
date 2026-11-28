import { KeyRound, Loader2, Save, ShieldCheck, UserRound, Warehouse } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PageHeader } from "@/components/PageHeader";
import { RoleBadge } from "@/components/RoleBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { ApiError, api, setToken } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { User } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

export default function SettingsPage() {
  const { user, setUser, hasRole } = useAuth();
  const { success, error: toastError } = useToast();
  const [profile, setProfile] = useState({
    full_name: user?.full_name ?? "",
    email: user?.email ?? "",
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});

  const [passwords, setPasswords] = useState({ current_password: "", new_password: "", confirm: "" });
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [passwordSaving, setPasswordSaving] = useState(false);

  async function handleProfileSave(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    const errors: Record<string, string> = {};
    if (!profile.full_name.trim()) errors.full_name = "Full name is required.";
    if (!profile.email.trim()) errors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) errors.email = "Enter a valid email.";
    setProfileErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setProfileSaving(true);
    try {
      const updated = await api.patch<User>("/auth/me/", {
        full_name: profile.full_name.trim(),
        email: profile.email.trim(),
      });
      setUser(updated);
      success("Profile updated.");
    } catch (err) {
      if (err instanceof ApiError) setProfileErrors(err.errors);
      toastError(err instanceof Error ? err.message : "Unable to update profile.");
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePasswordSave(event: FormEvent) {
    event.preventDefault();
    const errors: Record<string, string> = {};
    if (!passwords.current_password) errors.current_password = "Enter your current password.";
    if (passwords.new_password.length < 8) errors.new_password = "Use at least 8 characters.";
    if (passwords.new_password !== passwords.confirm) errors.confirm = "Passwords do not match.";
    setPasswordErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setPasswordSaving(true);
    try {
      const result = await api.post<{ token: string }>("/auth/change-password/", {
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      if (result.token) setToken(result.token);
      setPasswords({ current_password: "", new_password: "", confirm: "" });
      success("Password updated.");
    } catch (err) {
      if (err instanceof ApiError) setPasswordErrors(err.errors);
      toastError(err instanceof Error ? err.message : "Unable to change password.");
    } finally {
      setPasswordSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your account, security and view warehouse system configuration."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <UserRound className="h-4 w-4 text-ink-muted" /> Profile
              </CardTitle>
              <CardDescription>Your account details as shown across the console.</CardDescription>
            </div>
            <RoleBadge role={user?.role ?? "TECHNICIAN"} />
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleProfileSave} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="full_name">Full name</Label>
                  <Input
                    id="full_name"
                    value={profile.full_name}
                    onChange={(event) => setProfile({ ...profile, full_name: event.target.value })}
                  />
                  {profileErrors.full_name && (
                    <p className="text-[11px] text-red-600">{profileErrors.full_name}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={profile.email}
                    onChange={(event) => setProfile({ ...profile, email: event.target.value })}
                  />
                  {profileErrors.email && (
                    <p className="text-[11px] text-red-600">{profileErrors.email}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>Username</Label>
                  <Input value={user?.username ?? ""} disabled />
                </div>
                <div className="space-y-1.5">
                  <Label>Role</Label>
                  <Input value={user?.role ?? ""} disabled />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] text-ink-muted">
                  Username and role changes are handled by an administrator.
                </p>
                <Button type="submit" size="sm" disabled={profileSaving}>
                  {profileSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-ink-muted" /> Account
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Account status</span>
              <span className="font-medium text-emerald-600">Active</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Member since</span>
              <span className="font-medium text-ink">{formatDateTime(user?.date_joined)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Last login</span>
              <span className="font-medium text-ink">{formatDateTime(user?.last_login)}</span>
            </div>
            {hasRole("ADMIN") && (
              <div className="rounded-xl bg-brand-50 p-3 text-[11px] text-brand-700">
                You have full administrative access, including user management and warehouse
                operations.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-ink-muted" /> Change password
              </CardTitle>
              <CardDescription>
                Updating your password signs out other active sessions.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handlePasswordSave} className="grid gap-4 sm:grid-cols-3" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="current">Current password</Label>
                <Input
                  id="current"
                  type="password"
                  autoComplete="current-password"
                  value={passwords.current_password}
                  onChange={(event) =>
                    setPasswords({ ...passwords, current_password: event.target.value })
                  }
                />
                {passwordErrors.current_password && (
                  <p className="text-[11px] text-red-600">{passwordErrors.current_password}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new">New password</Label>
                <Input
                  id="new"
                  type="password"
                  autoComplete="new-password"
                  value={passwords.new_password}
                  onChange={(event) =>
                    setPasswords({ ...passwords, new_password: event.target.value })
                  }
                />
                {passwordErrors.new_password && (
                  <p className="text-[11px] text-red-600">{passwordErrors.new_password}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm">Confirm password</Label>
                <Input
                  id="confirm"
                  type="password"
                  autoComplete="new-password"
                  value={passwords.confirm}
                  onChange={(event) => setPasswords({ ...passwords, confirm: event.target.value })}
                />
                {passwordErrors.confirm && (
                  <p className="text-[11px] text-red-600">{passwordErrors.confirm}</p>
                )}
              </div>
              <div className="sm:col-span-3 flex justify-end">
                <Button type="submit" size="sm" disabled={passwordSaving}>
                  {passwordSaving && <Loader2 className="h-4 w-4 animate-spin" />} Update password
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Warehouse className="h-4 w-4 text-ink-muted" /> Warehouse system
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Grid layout</span>
              <span className="font-medium text-ink">5 × 5</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Storage bays</span>
              <span className="font-medium text-ink">24</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Transfer point</span>
              <span className="font-medium text-ink">A1</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Pallets per bay</span>
              <span className="font-medium text-ink">1</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">API</span>
              <span className="font-mono text-[10px] text-ink-soft">/api/</span>
            </div>
            <p className="border-t border-border/70 pt-3 text-[11px] leading-relaxed text-ink-muted">
              Occupancy snapshots are recorded on every load and unload, keeping audit history
              reproducible.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
