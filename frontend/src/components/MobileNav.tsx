import {
  Boxes,
  ClipboardCheck,
  LayoutDashboard,
  Menu,
  Truck,
  Warehouse,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export function MobileNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { user } = useAuth();
  const isAuditorOrAdmin = user && (user.role === "AUDITOR" || user.role === "ADMIN");

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 block lg:hidden border-t border-border bg-surface/95 backdrop-blur-md shadow-lg"
      aria-label="Mobile Navigation"
    >
      <div className="flex h-16 items-center justify-around px-2 safe-area-pb">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            cn(
              "flex flex-col items-center justify-center min-w-[48px] min-h-[48px] rounded-xl px-2 py-1 text-[11px] font-medium transition-colors",
              isActive ? "text-brand-600 font-semibold" : "text-ink-muted hover:text-ink",
            )
          }
        >
          {({ isActive }) => (
            <>
              <LayoutDashboard className={cn("h-5 w-5 mb-0.5", isActive ? "text-brand-600" : "text-ink-muted")} />
              <span>Home</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/warehouse"
          className={({ isActive }) =>
            cn(
              "flex flex-col items-center justify-center min-w-[48px] min-h-[48px] rounded-xl px-2 py-1 text-[11px] font-medium transition-colors",
              isActive ? "text-brand-600 font-semibold" : "text-ink-muted hover:text-ink",
            )
          }
        >
          {({ isActive }) => (
            <>
              <Warehouse className={cn("h-5 w-5 mb-0.5", isActive ? "text-brand-600" : "text-ink-muted")} />
              <span>Map</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/pallets"
          className={({ isActive }) =>
            cn(
              "flex flex-col items-center justify-center min-w-[48px] min-h-[48px] rounded-xl px-2 py-1 text-[11px] font-medium transition-colors",
              isActive ? "text-brand-600 font-semibold" : "text-ink-muted hover:text-ink",
            )
          }
        >
          {({ isActive }) => (
            <>
              <Boxes className={cn("h-5 w-5 mb-0.5", isActive ? "text-brand-600" : "text-ink-muted")} />
              <span>Pallets</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/shuttle"
          className={({ isActive }) =>
            cn(
              "flex flex-col items-center justify-center min-w-[48px] min-h-[48px] rounded-xl px-2 py-1 text-[11px] font-medium transition-colors",
              isActive ? "text-brand-600 font-semibold" : "text-ink-muted hover:text-ink",
            )
          }
        >
          {({ isActive }) => (
            <>
              <Truck className={cn("h-5 w-5 mb-0.5", isActive ? "text-brand-600" : "text-ink-muted")} />
              <span>Shuttle</span>
            </>
          )}
        </NavLink>

        {isAuditorOrAdmin ? (
          <NavLink
            to="/auditor"
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center justify-center min-w-[48px] min-h-[48px] rounded-xl px-2 py-1 text-[11px] font-medium transition-colors",
                isActive ? "text-brand-600 font-semibold" : "text-ink-muted hover:text-ink",
              )
            }
          >
            {({ isActive }) => (
              <>
                <ClipboardCheck className={cn("h-5 w-5 mb-0.5", isActive ? "text-brand-600" : "text-ink-muted")} />
                <span>Audit</span>
              </>
            )}
          </NavLink>
        ) : (
          <button
            type="button"
            onClick={onOpenMenu}
            className="flex flex-col items-center justify-center min-w-[48px] min-h-[48px] rounded-xl px-2 py-1 text-[11px] font-medium text-ink-muted hover:text-ink transition-colors"
          >
            <Menu className="h-5 w-5 mb-0.5 text-ink-muted" />
            <span>Menu</span>
          </button>
        )}
      </div>
    </nav>
  );
}
