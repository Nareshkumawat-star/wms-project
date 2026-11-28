import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  Eye,
  Loader2,
  Plus,
  Search,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Location, Pallet } from "@/lib/types";
import { formatDate, formatDateTime } from "@/lib/utils";

export default function Pallets() {
  const { hasRole } = useAuth();
  const canOperate = hasRole("ADMIN", "TECHNICIAN");
  const { success, error: toastError } = useToast();

  const [pallets, setPallets] = useState<Pallet[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"ALL" | "LOADED" | "UNLOADED">("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    pallet_number: "",
    barcode: "",
    product_name: "",
    quantity: "",
    location: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formMessage, setFormMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const [loadPallet, setLoadPallet] = useState<Pallet | null>(null);
  const [loadLocation, setLoadLocation] = useState("");
  const [loadError, setLoadError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [unloadPallet, setUnloadPallet] = useState<Pallet | null>(null);
  const [details, setDetails] = useState<Pallet | null>(null);

  const freeLocations = locations
    .filter((location) => !location.is_transfer_point && !location.is_occupied)
    .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (status !== "ALL") params.set("status", status);
      const query = params.toString();
      const [palletsData, locationsData] = await Promise.all([
        api.get<Pallet[]>(`/pallets/${query ? `?${query}` : ""}`),
        api.get<Location[]>("/locations/"),
      ]);
      setPallets(palletsData);
      setLocations(locationsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load pallets.");
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.pallet_number.trim()) nextErrors.pallet_number = "Pallet number is required.";
    if (!form.barcode.trim()) nextErrors.barcode = "Barcode is required.";
    if (!form.product_name.trim()) nextErrors.product_name = "Product name is required.";
    const quantity = Number(form.quantity);
    if (!form.quantity || !Number.isInteger(quantity) || quantity <= 0) {
      nextErrors.quantity = "Enter a positive whole number.";
    }
    setFormErrors(nextErrors);
    setFormMessage("");
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const created = await api.post<Pallet>("/pallets/", {
        pallet_number: form.pallet_number.trim(),
        barcode: form.barcode.trim(),
        product_name: form.product_name.trim(),
        quantity,
      });
      if (form.location) {
        await api.post(`/pallets/${created.id}/load/`, { location: form.location });
        success(`${created.pallet_number} registered and loaded into ${form.location}.`);
      } else {
        success(`${created.pallet_number} registered.`);
      }
      setCreateOpen(false);
      setForm({ pallet_number: "", barcode: "", product_name: "", quantity: "", location: "" });
      await load();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormErrors(err.errors);
        setFormMessage(err.message);
      } else {
        setFormMessage("Unable to register the pallet.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleLoad() {
    if (!loadPallet) return;
    if (!loadLocation) {
      setLoadError("Choose a free storage location.");
      return;
    }
    setActionLoading(true);
    setLoadError("");
    try {
      await api.post(`/pallets/${loadPallet.id}/load/`, { location: loadLocation });
      success(`${loadPallet.pallet_number} loaded into ${loadLocation}.`);
      setLoadPallet(null);
      setLoadLocation("");
      await load();
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : "Unable to load the pallet.");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleUnload() {
    if (!unloadPallet) return;
    setActionLoading(true);
    try {
      await api.post(`/pallets/${unloadPallet.id}/unload/`);
      success(`${unloadPallet.pallet_number} unloaded and removed from warehouse stock.`);
      setUnloadPallet(null);
      await load();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Unable to unload the pallet.");
    } finally {
      setActionLoading(false);
    }
  }

  const loadedCount = pallets.filter((pallet) => pallet.status === "LOADED").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pallet management"
        description="Register pallets, load them into free bays and unload stock when it leaves the warehouse."
        actions={
          canOperate && (
            <Button
              onClick={() => {
                setFormErrors({});
                setFormMessage("");
                setCreateOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Register pallet
            </Button>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total pallets", value: pallets.length },
          { label: "In stock", value: loadedCount },
          { label: "Released", value: pallets.length - loadedCount },
          { label: "Free bays", value: freeLocations.length },
        ].map((item) => (
          <div key={item.label} className="card-surface px-4 py-3">
            <p className="text-[11px] font-medium text-ink-muted">{item.label}</p>
            <p className="mt-0.5 text-lg font-semibold text-ink">{item.value}</p>
          </div>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <Input
              className="pl-9"
              placeholder="Search pallet number, barcode, product or location…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              value={status}
              onValueChange={(value) => setStatus(value as "ALL" | "LOADED" | "UNLOADED")}
            >
              <SelectTrigger>
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="LOADED">Loaded</SelectItem>
                <SelectItem value="UNLOADED">Unloaded</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : loading ? (
          <TableSkeleton rows={6} columns={6} />
        ) : pallets.length === 0 ? (
          <EmptyState
            title="No pallets found"
            description="Register a pallet to start tracking warehouse stock."
            icon={<Boxes className="h-6 w-6" />}
            action={
              canOperate ? (
                <Button size="sm" variant="secondary" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Register pallet
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Mobile Card List View (< md) */}
            <div className="divide-y divide-border/70 md:hidden">
              {pallets.map((pallet) => (
                <div key={pallet.id} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-ink">{pallet.pallet_number}</span>
                      {pallet.location ? (
                        <Badge variant="outline">{pallet.location}</Badge>
                      ) : (
                        <span className="text-[11px] text-ink-muted">Unassigned</span>
                      )}
                    </div>
                    <Badge variant={pallet.status === "LOADED" ? "success" : "neutral"}>
                      {pallet.status === "LOADED" ? "Loaded" : "Unloaded"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-ink-soft">
                    <span className="font-medium text-ink">{pallet.product_name}</span>
                    <span>{pallet.quantity} units</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-ink-muted pt-1">
                    <span className="truncate max-w-[140px]">Barcode: {pallet.barcode}</span>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setDetails(pallet)}>
                        <Eye className="h-3.5 w-3.5" /> Details
                      </Button>
                      {canOperate &&
                        (pallet.status === "LOADED" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-amber-600 hover:bg-amber-50"
                            onClick={() => setUnloadPallet(pallet)}
                          >
                            <ArrowUpFromLine className="h-3.5 w-3.5" /> Unload
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-emerald-600 hover:bg-emerald-50"
                            onClick={() => {
                              setLoadPallet(pallet);
                              setLoadLocation("");
                              setLoadError("");
                            }}
                          >
                            <ArrowDownToLine className="h-3.5 w-3.5" /> Load
                          </Button>
                        ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View (>= md) */}
            <div className="hidden md:block overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wide text-ink-muted">
                    <th className="px-4 py-3 font-semibold">Pallet</th>
                    <th className="px-4 py-3 font-semibold">Barcode</th>
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Qty</th>
                    <th className="px-4 py-3 font-semibold">Location</th>
                    <th className="px-4 py-3 font-semibold">Loaded</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pallets.map((pallet) => (
                    <tr key={pallet.id} className="border-b border-border/70 last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-ink">
                        {pallet.pallet_number}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-ink-soft">{pallet.barcode}</td>
                      <td className="px-4 py-3 text-xs text-ink">{pallet.product_name}</td>
                      <td className="px-4 py-3 text-xs text-ink-soft">{pallet.quantity}</td>
                      <td className="px-4 py-3">
                        {pallet.location ? (
                          <Badge variant="outline">{pallet.location}</Badge>
                        ) : (
                          <span className="text-xs text-ink-muted">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted">{formatDate(pallet.loaded_at)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={pallet.status === "LOADED" ? "success" : "neutral"}>
                          {pallet.status === "LOADED" ? "Loaded" : "Unloaded"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="View details"
                            onClick={() => setDetails(pallet)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {canOperate &&
                            (pallet.status === "LOADED" ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Unload pallet"
                                className="text-amber-600 hover:bg-amber-50"
                                onClick={() => setUnloadPallet(pallet)}
                              >
                                <ArrowUpFromLine className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Load pallet"
                                className="text-emerald-600 hover:bg-emerald-50"
                                onClick={() => {
                                  setLoadPallet(pallet);
                                  setLoadLocation("");
                                  setLoadError("");
                                }}
                              >
                                <ArrowDownToLine className="h-4 w-4" />
                              </Button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Register pallet</DialogTitle>
            <DialogDescription>
              Pallet numbers and barcodes must be unique. Optionally load it into a free bay immediately.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pallet_number">Pallet number</Label>
                <Input
                  id="pallet_number"
                  placeholder="PLT-1042"
                  value={form.pallet_number}
                  onChange={(event) => setForm({ ...form, pallet_number: event.target.value })}
                />
                {formErrors.pallet_number && (
                  <p className="text-[11px] text-red-600">{formErrors.pallet_number}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="barcode">Barcode</Label>
                <Input
                  id="barcode"
                  placeholder="8901234567890"
                  value={form.barcode}
                  onChange={(event) => setForm({ ...form, barcode: event.target.value })}
                />
                {formErrors.barcode && (
                  <p className="text-[11px] text-red-600">{formErrors.barcode}</p>
                )}
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="product_name">Product name</Label>
                <Input
                  id="product_name"
                  placeholder="Industrial bearings"
                  value={form.product_name}
                  onChange={(event) => setForm({ ...form, product_name: event.target.value })}
                />
                {formErrors.product_name && (
                  <p className="text-[11px] text-red-600">{formErrors.product_name}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min={1}
                  step={1}
                  placeholder="120"
                  value={form.quantity}
                  onChange={(event) => setForm({ ...form, quantity: event.target.value })}
                />
                {formErrors.quantity && (
                  <p className="text-[11px] text-red-600">{formErrors.quantity}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Load into (optional)</Label>
                <Select
                  value={form.location}
                  onValueChange={(value) =>
                    setForm({ ...form, location: value === "none" ? "" : value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Keep unloaded" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Keep unloaded</SelectItem>
                    {freeLocations.map((location) => (
                      <SelectItem key={location.id} value={location.code}>
                        {location.code} — free
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formErrors.location && (
                  <p className="text-[11px] text-red-600">{formErrors.location}</p>
                )}
              </div>
            </div>

            {formMessage && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {formMessage}
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Register pallet
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!loadPallet}
        onOpenChange={(open) => {
          if (!open) setLoadPallet(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Load {loadPallet?.pallet_number}</DialogTitle>
            <DialogDescription>
              Choose a free storage location. Occupied bays and the A1 transfer point are not available.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Storage location</Label>
            <Select value={loadLocation} onValueChange={setLoadLocation}>
              <SelectTrigger>
                <SelectValue placeholder="Select a free bay" />
              </SelectTrigger>
              <SelectContent>
                {freeLocations.length === 0 ? (
                  <SelectItem value="__none" disabled>
                    No free locations available
                  </SelectItem>
                ) : (
                  freeLocations.map((location) => (
                    <SelectItem key={location.id} value={location.code}>
                      {location.code} — free
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {loadError && <p className="text-[11px] text-red-600">{loadError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLoadPallet(null)}>
              Cancel
            </Button>
            <Button onClick={() => void handleLoad()} disabled={actionLoading || freeLocations.length === 0}>
              {actionLoading && <Loader2 className="h-4 w-4 animate-spin" />} Load pallet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!unloadPallet}
        onOpenChange={(open) => !open && setUnloadPallet(null)}
        title="Unload pallet?"
        description={`${unloadPallet?.pallet_number} will be removed from ${unloadPallet?.location ?? "its location"} and released from warehouse stock. The record is kept for audit history.`}
        confirmLabel="Unload pallet"
        destructive
        loading={actionLoading}
        onConfirm={() => void handleUnload()}
      />

      <Dialog open={!!details} onOpenChange={(open) => !open && setDetails(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Pallet {details?.pallet_number}</DialogTitle>
            <DialogDescription>Full pallet record and storage details.</DialogDescription>
          </DialogHeader>
          {details && (
            <div className="space-y-2 text-sm">
              {[
                { label: "Barcode", value: details.barcode, mono: true },
                { label: "Product", value: details.product_name },
                { label: "Quantity", value: `${details.quantity} units` },
                { label: "Location", value: details.location ?? "Not stored" },
                { label: "Status", value: details.status === "LOADED" ? "Loaded" : "Unloaded" },
                { label: "Loaded at", value: formatDateTime(details.loaded_at) },
                { label: "Unloaded at", value: formatDateTime(details.unloaded_at) },
                { label: "Registered", value: formatDateTime(details.created_at) },
                {
                  label: "Days in storage",
                  value: details.days_in_storage === null ? "—" : `${details.days_in_storage} days`,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-4 border-b border-border/70 pb-2 last:border-0"
                >
                  <span className="text-ink-muted">{item.label}</span>
                  <span className={`text-right font-medium text-ink ${item.mono ? "font-mono text-xs" : ""}`}>
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
