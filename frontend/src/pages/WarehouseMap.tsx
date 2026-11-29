import { ArrowRightLeft, Boxes, RefreshCw, Truck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import type { Location } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";

const COLUMNS = ["A", "B", "C", "D", "E"];
const ROWS = [5, 4, 3, 2, 1];

export default function WarehouseMapPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Location | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await api.get<Location[]>("/locations/");
      setLocations(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load the warehouse map.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => void load(), 4000);
    return () => window.clearInterval(interval);
  }, [load]);

  function at(column: string, row: number) {
    return locations.find((location) => location.column === column && location.row === row);
  }

  const occupied = locations.filter((location) => location.is_occupied).length;
  const free = locations.filter((location) => !location.is_transfer_point && !location.is_occupied).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Warehouse floor map"
        description="Click any occupied bay to inspect the pallet stored there. The map refreshes automatically."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void load()}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="success">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Free · {free}
        </Badge>
        <Badge variant="danger">
          <span className="h-1.5 w-1.5 rounded-full bg-red-500" /> Occupied · {occupied}
        </Badge>
        <Badge variant="info">
          <Truck className="h-3 w-3" /> A1 transfer point
        </Badge>
        <span className="ml-auto text-[11px] text-ink-muted">Auto-refreshes every 4s</span>
      </div>

      <div className="card-surface p-4 sm:p-6">
        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : loading && locations.length === 0 ? (
          <div className="grid grid-cols-5 gap-2 sm:gap-3">
            {Array.from({ length: 25 }).map((_, index) => (
              <Skeleton key={index} className="aspect-square w-full rounded-xl" />
            ))}
          </div>
        ) : locations.length === 0 ? (
          <EmptyState
            title="No warehouse locations configured"
            description="Seed the warehouse grid to start mapping storage bays."
          />
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <div className="mx-auto w-full max-w-xl min-w-[280px]">
              <div className="mb-2 grid grid-cols-[22px_repeat(5,1fr)] gap-1.5 sm:grid-cols-[28px_repeat(5,1fr)] sm:gap-3">
                <div />
                {COLUMNS.map((column) => (
                  <div key={column} className="text-center text-[10px] font-semibold text-ink-muted sm:text-[11px]">
                    {column}
                  </div>
                ))}
              </div>
              {ROWS.map((row) => (
                <div
                  key={row}
                  className="mb-1.5 grid grid-cols-[22px_repeat(5,1fr)] items-center gap-1.5 sm:mb-2 sm:grid-cols-[28px_repeat(5,1fr)] sm:gap-3"
                >
                  <div className="text-center text-[10px] font-semibold text-ink-muted sm:text-[11px]">{row}</div>
                  {COLUMNS.map((column) => {
                    const location = at(column, row);
                    if (!location) {
                      return (
                        <div
                          key={column}
                          className="aspect-square rounded-xl border border-dashed border-border bg-muted/40"
                        />
                      );
                    }
                    if (location.is_transfer_point) {
                      return (
                        <div
                          key={column}
                          className="group relative flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-sky-300 bg-sky-50 p-1 text-sky-700 sm:gap-1 sm:p-2"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
                          <span className="text-[10px] font-semibold sm:text-[11px]">{location.code}</span>
                          <span className="hidden text-[9px] uppercase tracking-wide md:block">
                            Transfer
                          </span>
                        </div>
                      );
                    }
                    return (
                      <button
                        key={column}
                        type="button"
                        onClick={() => setSelected(location)}
                        className={cn(
                          "group relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border p-1 text-center transition-all duration-150 active:scale-95 sm:gap-1 sm:p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                          location.is_occupied
                            ? "border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100/60 hover:shadow-sm"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100/60 hover:shadow-sm",
                        )}
                      >
                        <Boxes className="h-3 w-3 sm:h-4 sm:w-4" />
                        <span className="text-[10px] font-semibold sm:text-xs">{location.code}</span>
                        <span className="hidden text-[9px] font-medium uppercase tracking-wide opacity-80 md:block">
                          {location.is_occupied ? "Occupied" : "Free"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Location {selected.code}</DialogTitle>
                <DialogDescription>
                  {selected.is_occupied
                    ? "A pallet is currently stored in this bay."
                    : "This bay is free and ready for a pallet."}
                </DialogDescription>
              </DialogHeader>

              {selected.is_occupied && selected.pallet ? (
                <div className="space-y-3">
                  {[
                    { label: "Location ID", value: selected.code },
                    { label: "Pallet number", value: selected.pallet.pallet_number },
                    {
                      label: "Barcode",
                      value: selected.pallet.barcode,
                      mono: true,
                    },
                    { label: "Product name", value: selected.pallet.product_name },
                    { label: "Quantity", value: `${selected.pallet.quantity} units` },
                    { label: "Loading date", value: formatDateTime(selected.pallet.loaded_at) },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-4 border-b border-border/70 pb-2 text-sm last:border-0"
                    >
                      <span className="text-ink-muted">{item.label}</span>
                      <span
                        className={cn(
                          "text-right font-medium text-ink",
                          item.mono && "font-mono text-xs",
                        )}
                      >
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-xl bg-emerald-50 px-4 py-8 text-center">
                  <Boxes className="h-6 w-6 text-emerald-600" />
                  <p className="text-sm font-semibold text-emerald-800">Available storage</p>
                  <p className="text-xs text-emerald-700">
                    Load a pallet into {selected.code} from Pallet Management.
                  </p>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
