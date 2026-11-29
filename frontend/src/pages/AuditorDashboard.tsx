import { Boxes, ClipboardCheck, LayoutGrid, PackageOpen, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import type { AuditSummary, Snapshot } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export default function AuditorDashboard() {
  const { loading: authLoading } = useAuth();
  const [summary, setSummary] = useState<AuditSummary | null>(null);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryData, historyData] = await Promise.all([
        api.get<AuditSummary>("/audit/summary/"),
        api.get<Snapshot[]>("/dashboard/occupancy-history/"),
      ]);
      setSummary(summaryData);
      setHistory(historyData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load audit data.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Wait for auth bootstrap before fetching to avoid spurious 401s
  useEffect(() => {
    if (!authLoading) void load();
  }, [authLoading, load]);

  const chartData = history.map((snapshot) => ({
    day: new Date(snapshot.date).toLocaleDateString("en-GB", { weekday: "short" }),
    date: formatDate(snapshot.date),
    Occupied: snapshot.occupied,
    Free: snapshot.free,
  }));

  const averageOccupancy =
    history.length === 0
      ? 0
      : Math.round(
          (history.reduce((total, snapshot) => total + snapshot.occupied / snapshot.total, 0) /
            history.length) *
            1000,
        ) / 10;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auditor dashboard"
        description="Occupancy compliance, seven-day capacity history and pallet inspection records."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void load()} disabled={loading}>
            <ShieldCheck className="h-3.5 w-3.5" /> Re-run audit view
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
              label="Occupied locations"
              value={summary?.occupied ?? 0}
              hint="Pallets currently in storage"
              icon={Boxes}
              tone="red"
              loading={loading}
            />
            <StatCard
              label="Free locations"
              value={summary?.free ?? 0}
              hint="Available storage bays"
              icon={PackageOpen}
              tone="green"
              loading={loading}
            />
            <StatCard
              label="Occupancy rate"
              value={`${summary?.occupancy_percentage ?? 0}%`}
              hint={`7-day average ${averageOccupancy}%`}
              icon={LayoutGrid}
              tone="brand"
              loading={loading}
            />
            <StatCard
              label="Pallets in inspection"
              value={summary?.inspections.length ?? 0}
              hint="Loaded pallets under review"
              icon={ClipboardCheck}
              tone="sky"
              loading={loading}
            />
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Seven-day occupancy history</CardTitle>
                <CardDescription>
                  Occupied versus free capacity, recorded from warehouse operations
                </CardDescription>
              </div>
              <Badge variant="info">{history.length} days recorded</Badge>
            </CardHeader>
            <CardContent className="pt-4">
              {loading ? (
                <Skeleton className="h-[280px] w-full" />
              ) : chartData.length === 0 ? (
                <EmptyState
                  title="No history available"
                  description="Occupancy snapshots are created automatically as pallets are loaded and unloaded."
                />
              ) : (
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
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
                        cursor={{ fill: "#f1f2f7" }}
                        contentStyle={{
                          borderRadius: 12,
                          border: "1px solid #e6e8f0",
                          fontSize: 12,
                          boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
                        }}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ""}
                      />
                      <Legend
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
                      />
                      <Bar dataKey="Occupied" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={38} />
                      <Bar dataKey="Free" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={38} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="p-5">
              <div>
                <CardTitle>Pallet inspection information</CardTitle>
                <CardDescription>
                  Loaded pallets with storage duration for compliance review
                </CardDescription>
              </div>
            </CardHeader>
            {loading ? (
              <TableSkeleton rows={4} columns={5} />
            ) : !summary?.inspections.length ? (
              <EmptyState
                title="No pallets to inspect"
                description="Pallet inspection records appear as soon as stock is loaded."
                icon={<ClipboardCheck className="h-6 w-6" />}
              />
            ) : (
              <>
                {/* Mobile Inspection Cards (< md) */}
                <div className="divide-y divide-border/70 md:hidden mt-2">
                  {summary.inspections.map((pallet) => {
                    const days = pallet.days_in_storage ?? 0;
                    const requiresInspection = days >= 3;
                    return (
                      <div key={pallet.id} className="p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-ink">{pallet.pallet_number}</span>
                          <Badge variant={requiresInspection ? "warning" : "success"}>
                            {requiresInspection ? "Review required" : "Within limits"}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between text-xs text-ink-soft">
                          <span className="font-medium text-ink">{pallet.product_name}</span>
                          <Badge variant="outline">{pallet.location}</Badge>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-ink-muted pt-1">
                          <span>{pallet.quantity} units · {days} days stored</span>
                          <span>Loaded {formatDate(pallet.loaded_at)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Inspection Table (>= md) */}
                <div className="hidden md:block mt-4 overflow-x-auto scrollbar-thin">
                  <table className="w-full min-w-[820px] text-left text-sm">
                    <thead>
                      <tr className="border-y border-border bg-muted/40 text-[11px] uppercase tracking-wide text-ink-muted">
                        <th className="px-5 py-3 font-semibold">Pallet</th>
                        <th className="px-5 py-3 font-semibold">Product</th>
                        <th className="px-5 py-3 font-semibold">Quantity</th>
                        <th className="px-5 py-3 font-semibold">Location</th>
                        <th className="px-5 py-3 font-semibold">Loaded on</th>
                        <th className="px-5 py-3 font-semibold">Days stored</th>
                        <th className="px-5 py-3 font-semibold">Inspection</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.inspections.map((pallet) => {
                        const days = pallet.days_in_storage ?? 0;
                        const requiresInspection = days >= 3;
                        return (
                          <tr key={pallet.id} className="border-b border-border/70 last:border-0">
                            <td className="px-5 py-3 font-mono text-xs font-semibold text-ink">
                              {pallet.pallet_number}
                            </td>
                            <td className="px-5 py-3 text-xs text-ink">{pallet.product_name}</td>
                            <td className="px-5 py-3 text-xs text-ink-soft">{pallet.quantity}</td>
                            <td className="px-5 py-3">
                              <Badge variant="outline">{pallet.location}</Badge>
                            </td>
                            <td className="px-5 py-3 text-xs text-ink-muted">
                              {formatDate(pallet.loaded_at)}
                            </td>
                            <td className="px-5 py-3 text-xs text-ink-soft">{days} days</td>
                            <td className="px-5 py-3">
                              <Badge variant={requiresInspection ? "warning" : "success"}>
                                {requiresInspection ? "Review required" : "Within limits"}
                              </Badge>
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
        </>
      )}
    </div>
  );
}
