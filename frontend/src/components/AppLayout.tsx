import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { MobileNav } from "./MobileNav";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  "/": { title: "Overview", subtitle: "Live warehouse performance and stock movement" },
  "/warehouse": { title: "Warehouse Map", subtitle: "5×5 storage grid · A1 transfer point" },
  "/users": { title: "User Management", subtitle: "Accounts, roles and access control" },
  "/pallets": { title: "Pallet Management", subtitle: "Register, load and unload pallets" },
  "/auditor": { title: "Auditor Dashboard", subtitle: "Occupancy history and pallet inspections" },
  "/shuttle": { title: "Shuttle Status", subtitle: "Fleet status and battery levels" },
  "/settings": { title: "Settings", subtitle: "Profile, security and system information" },
};

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const meta = PAGE_META[location.pathname] ?? { title: "Warehouse", subtitle: "" };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:pl-[264px]">
        <Topbar
          title={meta.title}
          subtitle={meta.subtitle}
          onOpenMenu={() => setSidebarOpen(true)}
        />
        <main className="mx-auto w-full max-w-[1400px] p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
          <Outlet />
        </main>
      </div>
      <MobileNav onOpenMenu={() => setSidebarOpen(true)} />
    </div>
  );
}
