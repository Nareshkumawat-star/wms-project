import { Battery, BatteryCharging, BatteryLow, BatteryMedium, Truck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import type { Shuttle } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

const STATUS_STYLES: Record<
  Shuttle["status"],
  { badge: "success" | "info" | "warning" | "neutral"; bar: string; label: string }
> = {
  IDLE: { badge: "success", bar: "bg-emerald-500", label: "Idle" },
  IN_TRANSIT: { badge: "info", bar: "bg-sky-500", label: "In transit" },
  CHARGING: { badge: "warning", bar: "bg-amber-500", label: "Charging" },
  MAINTENANCE: { badge: "neutral", bar: "bg-slate-400", label: "Maintenance" },
};

function batteryTone(level: number) {
  if (level <= 20) return { text: "text-red-600", bar: "bg-red-500" };
  if (level <= 50) return { text: "text-amber-600", bar: "bg-amber-500" };
  return { text: "text-emerald-600", bar: "bg-emerald-500" };
}

function BatteryIcon({ level }: { level: number }) {
  if (level <= 20) return <BatteryLow className="h-4 w-4" />;
  if (level <= 60) return <BatteryMedium className="h-4 w-4" />;
  return <Battery className="h-4 w-4" />;
}

export default function ShuttleStatus() {
  const [shuttles, setShuttles] = useState<Shuttle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await api.get<Shuttle[]>("/shuttles/");
      setShuttles(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load shuttle status.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => void load(), 30000);
    return () => window.clearInterval(interval);
  }, [load]);

  const lowBattery = shuttles.filter((shuttle) => shuttle.battery <= 20).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shuttle fleet"
        description="Operational status and battery levels reported by warehouse shuttles."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void load()}>
            <Truck className="h-3.5 w-3.5" /> Refresh fleet
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total shuttles", value: shuttles.length },
          { label: "In transit", value: shuttles.filter((s) => s.status === "IN_TRANSIT").length },
          { label: "Charging", value: shuttles.filter((s) => s.status === "CHARGING").length },
          { label: "Low battery", value: lowBattery },
        ].map((item) => (
          <div key={item.label} className="card-surface px-4 py-3">
            <p className="text-[11px] font-medium text-ink-muted">{item.label}</p>
            <p className="mt-0.5 text-lg font-semibold text-ink">{item.value}</p>
          </div>
        ))}
      </div>

      {error ? (
        <Card>
          <ErrorState message={error} onRetry={() => void load()} />
        </Card>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-44 w-full rounded-2xl" />
          ))}
        </div>
      ) : shuttles.length === 0 ? (
        <Card>
          <EmptyState
            title="No shuttles registered"
            description="Shuttle records will appear here once the fleet is configured."
            icon={<Truck className="h-6 w-6" />}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shuttles.map((shuttle) => {
            const style = STATUS_STYLES[shuttle.status];
            const tone = batteryTone(shuttle.battery);
            return (
              <Card key={shuttle.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                      {shuttle.status === "CHARGING" ? (
                        <BatteryCharging className="h-5 w-5" />
                      ) : (
                        <Truck className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-ink">{shuttle.identifier}</p>
                      <p className="text-[11px] text-ink-muted">Warehouse shuttle</p>
                    </div>
                  </div>
                  <Badge variant={style.badge}>{style.label}</Badge>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-ink-soft">
                      <BatteryIcon level={shuttle.battery} /> Battery
                    </span>
                    <span className={cn("font-semibold", tone.text)}>{shuttle.battery}%</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full transition-all", tone.bar)}
                      style={{ width: `${Math.min(Math.max(shuttle.battery, 0), 100)}%` }}
                    />
                  </div>
                  {shuttle.battery <= 20 && (
                    <p className="mt-2 text-[11px] font-medium text-red-600">
                      Low battery — route to charging bay.
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 text-[11px] text-ink-muted">
                  <span>Status</span>
                  <span className="font-medium text-ink-soft">{style.label}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-ink-muted">
                  <span>Last update</span>
                  <span className="font-medium text-ink-soft">{timeAgo(shuttle.last_updated)}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
