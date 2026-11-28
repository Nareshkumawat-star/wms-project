import { ArrowRight, Boxes, Loader2, Lock, ShieldCheck, User as UserIcon, Warehouse } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const DEMO_ACCOUNTS = [
  { role: "Admin", username: "admin", password: "Admin@12345" },
  { role: "Auditor", username: "auditor", password: "Auditor@12345" },
  { role: "Technician", username: "technician", password: "Tech@12345" },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? "/";

  useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Enter both your username and password.");
      return;
    }
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(900px circle at 15% 10%, rgba(79,70,229,0.55), transparent 55%), radial-gradient(700px circle at 85% 90%, rgba(14,165,233,0.35), transparent 55%)",
          }}
        />
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur">
            <Warehouse className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight">Northwind WMS</p>
            <p className="text-[11px] text-white/60">Warehouse management console</p>
          </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            Every pallet, location and shuttle — in one operational view.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            A 5×5 storage grid with 24 storage bays and one transfer point, real-time occupancy,
            role-based access and full audit history for your warehouse team.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-3">
            {[
              { icon: Boxes, label: "24 storage bays" },
              { icon: ShieldCheck, label: "Role-based access" },
              { icon: UserIcon, label: "Audit trail" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur">
                <Icon className="h-4 w-4 text-white/80" />
                <p className="mt-2 text-[11px] leading-snug text-white/70">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-[11px] text-white/40">
          © {new Date().getFullYear()} Northwind Warehouse Operations
        </p>
      </div>

      <div className="flex items-center justify-center bg-background px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">
              <Warehouse className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold">Northwind WMS</p>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-ink">Sign in</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Use your warehouse account to access the console.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <Input
                  id="username"
                  autoComplete="username"
                  className="pl-9"
                  placeholder="e.g. admin"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  className="pl-9"
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
                </>
              ) : (
                <>
                  Sign in <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-8 rounded-xl border border-border bg-surface p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Demo accounts
            </p>
            <div className="mt-2 space-y-1">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.username}
                  type="button"
                  onClick={() => {
                    setUsername(account.username);
                    setPassword(account.password);
                    setError("");
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition-colors hover:bg-muted"
                >
                  <span className="font-medium text-ink">{account.role}</span>
                  <span className="font-mono text-[11px] text-ink-muted">
                    {account.username} · {account.password}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
