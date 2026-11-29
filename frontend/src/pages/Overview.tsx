import {
  Activity as ActivityIcon,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  LayoutGrid,
  Lock,
  PackageOpen,
  ShieldCheck,
  UserCog,
  Users,
  Wrench,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { EmptyState, ErrorState } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { DashboardStats, Pallet, Snapshot } from "@/lib/types";
import { formatDate, timeAgo } from "@/lib/utils";

function PalletRow({ pallet, unloading = false }: { pallet: Pallet; unloading?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/70 py-2.5 last:border-0">
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-ink">{pallet.pallet_number}</p>
        <p className="truncate text-[11px] text-ink-muted">{pallet.product_name}</p>
      </div>
      <div className="text-right">
        <Badge variant={unloading ? "neutral" : "success"}>{pallet.location ?? "Released"}</Badge>
        <p className="mt-1 text-[10px] text-ink-muted">
          {timeAgo(unloading ? pallet.unloaded_at : pallet.loaded_at)}
        </p>
      </div>
    </div>
  );
}

export default function Overview() {
  const { user, loading: authLoading } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsData, historyData] = await Promise.all([
        api.get<DashboardStats>("/dashboard/stats/"),
        api.get<Snapshot[]>("/dashboard/occupancy-history/").catch(() => []),
      ]);
      setStats(statsData);
      setHistory(historyData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Wait for auth to finish bootstrapping (token read from localStorage)
  // before firing API calls – prevents spurious 401 errors on first load.
  useEffect(() => {
    if (!authLoading) void load();
  }, [authLoading, load]);

  const chartData = history.map((snapshot) => ({
    day: new Date(snapshot.date).toLocaleDateString("en-GB", { weekday: "short" }),
    date: formatDate(snapshot.date),
    Occupied: snapshot.occupied,
    Free: snapshot.free,
  }));

  const occupancy = stats?.locations.occupancy_percentage ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name.split(" ")[0] ?? "there"}`}
        description="Live warehouse occupancy, stock movement and team access at a glance."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void load()} disabled={loading}>
            <ActivityIcon className="h-3.5 w-3.5" /> Refresh data
          </Button>
        }
      />

      {error ? (
        <Card>
          <ErrorState message={error} onRetry={() => void load()} />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total storage locations"
              value={stats?.locations.total ?? 0}
              hint="Excludes transfer point A1"
              icon={LayoutGrid}
              loading={loading}
            />
            <StatCard
              label="Occupied locations"
              value={stats?.locations.occupied ?? 0}
              hint={`${occupancy}% of storage capacity`}
              icon={Boxes}
              tone="red"
              loading={loading}
            />
            <StatCard
              label="Free locations"
              value={stats?.locations.free ?? 0}
              hint="Ready for loading"
              icon={PackageOpen}
              tone="green"
              loading={loading}
            />
            <StatCard
              label="Total pallets"
              value={stats?.pallets.total ?? 0}
              hint={`${stats?.pallets.loaded ?? 0} in stock · ${stats?.pallets.unloaded ?? 0} released`}
              icon={PackageOpen}
              tone="sky"
              loading={loading}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total users"
              value={stats?.users.total ?? 0}
              hint={`${stats?.users.active ?? 0} active accounts`}
              icon={Users}
              tone="violet"
              loading={loading}
            />
            <StatCard
              label="Technicians"
              value={stats?.users.technicians ?? 0}
              hint="Warehouse floor operators"
              icon={Wrench}
              tone="amber"
              loading={loading}
            />
            <StatCard
              label="Auditors"
              value={stats?.users.auditors ?? 0}
              hint="Inspection & compliance"
              icon={ShieldCheck}
              tone="sky"
              loading={loading}
            />
            <StatCard
              label="Administrators"
              value={stats?.users.admins ?? 0}
              hint="Full system access"
              icon={UserCog}
              tone="brand"
              loading={loading}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <div>
                  <CardTitle>Warehouse occupancy</CardTitle>
                  <CardDescription>Occupied vs free storage over the last 7 days</CardDescription>
                </div>
                <Badge variant={occupancy > 85 ? "danger" : occupancy > 60 ? "warning" : "success"}>
                  {occupancy}% occupied
                </Badge>
              </CardHeader>
              <CardContent className="pt-4">
                {loading ? (
                  <Skeleton className="h-[260px] w-full" />
                ) : chartData.length === 0 ? (
                  <EmptyState
                    title="No occupancy history yet"
                    description="History is recorded as stock operations are performed."
                  />
                ) : (
                  <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                        <defs>
                          <linearGradient id="occupiedFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.28} />
                            <stop offset="100%" stopColor="#4f46e5" stopOpacity={0.02} />
                          </linearGradient>
                          <linearGradient id="freeFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity={0.2} />
                            <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#eceef5" vertical={false} />
                        <XAxis
                          dataKey="day"
                          tickLine={false}
                          axisLine={false}
                          tick={{ fontSize: 11, fill: "#7c8698" }}
                        />
                        <YAxis
                          tickLine={false}
                          axisLine={false}
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#7c8698" }}
                        />
                        <Tooltip
                          contentStyle={{
                            borderRadius: 12,
                            border: "1px solid #e6e8f0",
                            fontSize: 12,
                            boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
                          }}
                          labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ""}
                        />
                        <Area
                          type="monotone"
                          dataKey="Occupied"
                          stroke="#4f46e5"
                          strokeWidth={2}
                          fill="url(#occupiedFill)"
                        />
                        <Area
                          type="monotone"
                          dataKey="Free"
                          stroke="#10b981"
                          strokeWidth={2}
                          fill="url(#freeFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Occupancy breakdown</CardTitle>
                  <CardDescription>Live capacity utilisation</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 pt-4">
                <div>
                  <div className="flex items-end justify-between">
                    <p className="text-3xl font-semibold tracking-tight text-ink">
                      {loading ? "—" : `${occupancy}%`}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      {stats?.locations.occupied ?? 0}/{stats?.locations.total ?? 0} bays
                    </p>
                  </div>
                  <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-brand-500 transition-all duration-500"
                      style={{ width: `${occupancy}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-2.5">
                  {[
                    { label: "Occupied", value: stats?.locations.occupied ?? 0, color: "bg-brand-500" },
                    { label: "Free", value: stats?.locations.free ?? 0, color: "bg-emerald-500" },
                    { label: "Transfer point", value: 1, color: "bg-sky-500" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-ink-soft">
                        <span className={`h-2 w-2 rounded-full ${item.color}`} />
                        {item.label}
                      </span>
                      <span className="font-semibold text-ink">{item.value}</span>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl bg-muted/70 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-ink-soft">
                    <Lock className="h-3.5 w-3.5" /> Warehouse policy
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                    One pallet per storage location. A1 is reserved for inbound/outbound transfers.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <div>
                  <CardTitle>Recent warehouse activity</CardTitle>
                  <CardDescription>Loads, unloads and access changes</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="pt-3">
                {loading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Skeleton key={index} className="h-11 w-full" />
                    ))}
                  </div>
                ) : !stats?.recent_activities.length ? (
                  <EmptyState title="No activity yet" description="Stock operations will appear here." />
                ) : (
                  <div className="divide-y divide-border/70">
                    {stats.recent_activities.map((activity) => (
                      <div key={activity.id} className="flex items-start gap-3 py-2.5">
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted text-ink-soft">
                          {activity.action === "LOAD" ? (
                            <ArrowDownToLine className="h-3.5 w-3.5" />
                          ) : activity.action === "UNLOAD" ? (
                            <ArrowUpFromLine className="h-3.5 w-3.5" />
                          ) : (
                            <Users className="h-3.5 w-3.5" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-ink">{activity.message}</p>
                          <p className="text-[11px] text-ink-muted">
                            {activity.actor_name} · {timeAgo(activity.created_at)}
                          </p>
                        </div>
                        {activity.location_code && (
                          <Badge variant="outline">{activity.location_code}</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Recently loaded</CardTitle>
                  <Badge variant="success">In stock</Badge>
                </CardHeader>
                <CardContent className="pt-2">
                  {loading ? (
                    <Skeleton className="h-32 w-full" />
                  ) : !stats?.recently_loaded.length ? (
                    <EmptyState title="Nothing loaded yet" icon={<ArrowDownToLine className="h-5 w-5" />} />
                  ) : (
                    stats.recently_loaded.map((pallet) => (
                      <PalletRow key={pallet.id} pallet={pallet} />
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recently unloaded</CardTitle>
                  <Badge variant="neutral">Released</Badge>
                </CardHeader>
                <CardContent className="pt-2">
                  {loading ? (
                    <Skeleton className="h-24 w-full" />
                  ) : !stats?.recently_unloaded.length ? (
                    <EmptyState title="Nothing unloaded yet" icon={<ArrowUpFromLine className="h-5 w-5" />} />
                  ) : (
                    stats.recently_unloaded.map((pallet) => (
                      <PalletRow key={pallet.id} pallet={pallet} unloading />
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
