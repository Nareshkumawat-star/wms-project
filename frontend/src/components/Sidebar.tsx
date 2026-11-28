import {
  Boxes,
  ClipboardCheck,
  LayoutDashboard,
  Settings,
  Truck,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/warehouse", label: "Warehouse Map", icon: Warehouse },
  { to: "/users", label: "User Management", icon: Users, roles: ["ADMIN"] },
  { to: "/pallets", label: "Pallet Management", icon: Boxes },
  { to: "/auditor", label: "Auditor Dashboard", icon: ClipboardCheck, roles: ["ADMIN", "AUDITOR"] },
  { to: "/shuttle", label: "Shuttle Status", icon: Truck },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-ink/40 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-border bg-surface transition-transform duration-200",
          "lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-sm">
              <Warehouse className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight text-ink">Northwind WMS</p>
              <p className="text-[11px] text-ink-muted">Warehouse console</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-muted lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 scrollbar-thin">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Operations
          </p>
          {NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role))).map(
            ({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-brand-50 text-brand-700"
                      : "text-ink-soft hover:bg-muted hover:text-ink",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        "h-[18px] w-[18px]",
                        isActive ? "text-brand-600" : "text-ink-muted group-hover:text-ink-soft",
                      )}
                    />
                    <span>{label}</span>
                    {isActive && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-500" />
                    )}
                  </>
                )}
              </NavLink>
            ),
          )}
        </nav>

        <div className="border-t border-border p-3">
          <div className="rounded-xl bg-gradient-to-br from-brand-50 to-surface p-3">
            <p className="text-[11px] font-semibold text-brand-700">Warehouse rules</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
              One pallet per location. A1 is reserved as the transfer point.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
