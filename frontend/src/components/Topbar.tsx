import { Bell, ChevronDown, LogOut, Menu, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { DashboardStats } from "@/lib/types";
import { cn, initials, timeAgo } from "@/lib/utils";
import { Badge } from "./ui/badge";

export function Topbar({
  title,
  subtitle,
  onOpenMenu,
}: {
  title: string;
  subtitle?: string;
  onOpenMenu: () => void;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [activities, setActivities] = useState<DashboardStats["recent_activities"]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
        setNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function toggleNotifications() {
    const next = !notificationsOpen;
    setNotificationsOpen(next);
    setProfileOpen(false);
    if (next && activities.length === 0) {
      setLoadingNotifications(true);
      try {
        const stats = await api.get<DashboardStats>("/dashboard/stats/");
        setActivities(stats.recent_activities);
      } catch {
        setActivities([]);
      } finally {
        setLoadingNotifications(false);
      }
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 sm:gap-3 border-b border-border bg-surface/90 px-3 sm:px-6 backdrop-blur">
      <button
        onClick={onOpenMenu}
        className="rounded-lg p-2 text-ink-soft hover:bg-muted lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-sm sm:text-[15px] font-semibold text-ink">{title}</h1>
        {subtitle && <p className="truncate text-[10px] sm:text-[11px] text-ink-muted">{subtitle}</p>}
      </div>

      <div ref={menuRef} className="relative flex items-center gap-1.5">
        <div className="relative">
          <button
            onClick={toggleNotifications}
            className="relative rounded-xl p-2.5 text-ink-soft transition-colors hover:bg-muted hover:text-ink"
            aria-label="Notifications"
          >
            <Bell className="h-[18px] w-[18px]" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-500 ring-2 ring-surface" />
          </button>
          {notificationsOpen && (
            <div className="absolute right-0 top-12 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <p className="text-sm font-semibold">Recent activity</p>
                <Badge variant="neutral">Live</Badge>
              </div>
              <div className="max-h-80 overflow-y-auto scrollbar-thin">
                {loadingNotifications ? (
                  <p className="px-4 py-6 text-center text-xs text-ink-muted">Loading…</p>
                ) : activities.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-ink-muted">
                    No warehouse activity yet.
                  </p>
                ) : (
                  activities.map((activity) => (
                    <div key={activity.id} className="border-b border-border/70 px-4 py-3 last:border-0">
                      <p className="text-xs font-medium text-ink">{activity.message}</p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {activity.actor_name} · {timeAgo(activity.created_at)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mx-1 hidden h-8 w-px bg-border sm:block" />

        <button
          onClick={() => {
            setProfileOpen((value) => !value);
            setNotificationsOpen(false);
          }}
          className={cn(
            "flex items-center gap-2.5 rounded-xl p-1.5 pr-2 transition-colors hover:bg-muted",
          )}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
            {initials(user?.name)}
          </div>
          <div className="hidden text-left sm:block">
            <p className="max-w-[150px] truncate text-xs font-semibold text-ink">{user?.name}</p>
            <p className="text-[10px] uppercase tracking-wide text-ink-muted">{user?.role}</p>
          </div>
          <ChevronDown className="hidden h-4 w-4 text-ink-muted sm:block" />
        </button>

        {profileOpen && (
          <div className="absolute right-0 top-14 w-56 overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
            <div className="border-b border-border px-4 py-3">
              <p className="text-sm font-semibold text-ink">{user?.name}</p>
              <p className="truncate text-[11px] text-ink-muted">{user?.email}</p>
            </div>
            <button
              onClick={() => {
                setProfileOpen(false);
                navigate("/settings");
              }}
              className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-ink-soft hover:bg-muted"
            >
              <UserRound className="h-4 w-4" /> Profile & settings
            </button>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 border-t border-border px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
