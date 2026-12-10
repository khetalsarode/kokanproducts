"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { VehicleArt } from "@/components/VehicleArt";
import { formatINR } from "@/lib/format";
import {
  VEHICLE_TYPES,
  type FuelPolicy,
  type RentalBooking,
  type RentalVehicle,
  type VehicleType,
  vehicleTypeLabel,
} from "@/lib/vehicleRentalTypes";

const emptyForm = {
  id: "",
  title: "",
  vehicleType: "car" as VehicleType,
  description: "",
  seats: "4",
  ratePerKm: "12",
  minCharge: "500",
  includesDriver: true,
  fuelPolicy: "extra" as FuelPolicy,
  imageUrl: "",
  imageUrl2: "",
  baseLocation: "Konkan, Maharashtra",
};

export function SellerVehiclesPanel({
  onMessage,
}: {
  onMessage: (msg: string) => void;
}) {
  const [vehicles, setVehicles] = useState<RentalVehicle[]>([]);
  const [bookings, setBookings] = useState<RentalBooking[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [view, setView] = useState<"fleet" | "bookings">("fleet");

  const load = useCallback(async () => {
    const [v, b] = await Promise.all([
      fetch("/api/seller/vehicles", { cache: "no-store" }),
      fetch("/api/seller/rental-bookings", { cache: "no-store" }),
    ]);
    if (v.ok) {
      setVehicles(((await v.json()) as { vehicles: RentalVehicle[] }).vehicles);
    }
    if (b.ok) {
      setBookings(((await b.json()) as { bookings: RentalBooking[] }).bookings);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/seller/vehicles", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: form.id || undefined,
        title: form.title,
        vehicleType: form.vehicleType,
        description: form.description,
        seats: Number(form.seats),
        ratePerKm: Number(form.ratePerKm),
        minCharge: Number(form.minCharge),
        includesDriver: form.includesDriver,
        fuelPolicy: form.fuelPolicy,
        imageUrl: form.imageUrl,
        imageUrl2: form.imageUrl2,
        baseLocation: form.baseLocation,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      message?: string;
    };
    onMessage(res.ok ? data.message || "Saved." : data.error || "Could not save.");
    if (res.ok) {
      setForm(emptyForm);
      await load();
    }
  }

  async function togglePause(id: string, pause: boolean) {
    const res = await fetch("/api/seller/vehicles", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, action: pause ? "pause" : "resume" }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      vehicles?: RentalVehicle[];
    };
    if (!res.ok) {
      onMessage(data.error || "Could not update vehicle.");
      return;
    }
    if (data.vehicles) setVehicles(data.vehicles);
    onMessage(pause ? "Vehicle paused." : "Vehicle listed again.");
  }

  async function updateBooking(
    id: string,
    status: "accepted" | "rejected" | "completed",
  ) {
    let reason = "";
    if (status === "rejected") {
      reason = window.prompt("Rejection reason (optional)") || "";
    }
    const res = await fetch("/api/seller/rental-bookings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status, reason }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    onMessage(res.ok ? `Booking ${status}.` : data.error || "Update failed.");
    await load();
  }

  const pendingBookings = bookings.filter((b) => b.status === "requested").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`rounded-full px-3 py-1.5 text-sm ${view === "fleet" ? "bg-sea text-foam" : "bg-white/70"}`}
          onClick={() => setView("fleet")}
        >
          My vehicles
        </button>
        <button
          type="button"
          className={`rounded-full px-3 py-1.5 text-sm ${view === "bookings" ? "bg-sea text-foam" : "bg-white/70"}`}
          onClick={() => setView("bookings")}
        >
          Rental bookings{pendingBookings ? ` (${pendingBookings})` : ""}
        </button>
      </div>

      {view === "fleet" && (
        <>
          <form
            onSubmit={onSave}
            className="grid gap-3 rounded-xl border border-sea/15 bg-white/60 p-4 md:grid-cols-2"
          >
            <h2 className="font-display text-xl md:col-span-2">
              {form.id ? "Edit vehicle" : "Add vehicle"}
            </h2>
            <p className="text-sm text-ink/55 md:col-span-2">
              New and edited listings go to admin approval before customers can book.
              Leave image blank to use a default photo for the vehicle type.
            </p>
            <label className="grid gap-1 text-sm md:col-span-2">
              <span>Title</span>
              <input
                className="field"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span>Type</span>
              <select
                className="field"
                value={form.vehicleType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    vehicleType: e.target.value as VehicleType,
                  })
                }
              >
                {VEHICLE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {vehicleTypeLabel[t]}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span>Seats</span>
              <input
                className="field"
                type="number"
                min={1}
                max={80}
                required
                value={form.seats}
                onChange={(e) => setForm({ ...form, seats: e.target.value })}
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span>Rate per km (₹)</span>
              <input
                className="field"
                type="number"
                min={0}
                step="0.01"
                required
                value={form.ratePerKm}
                onChange={(e) => setForm({ ...form, ratePerKm: e.target.value })}
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span>Minimum charge (₹)</span>
              <input
                className="field"
                type="number"
                min={0}
                step="0.01"
                required
                value={form.minCharge}
                onChange={(e) => setForm({ ...form, minCharge: e.target.value })}
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span>Base location</span>
              <input
                className="field"
                value={form.baseLocation}
                onChange={(e) =>
                  setForm({ ...form, baseLocation: e.target.value })
                }
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span>Fuel policy</span>
              <select
                className="field"
                value={form.fuelPolicy}
                onChange={(e) =>
                  setForm({
                    ...form,
                    fuelPolicy: e.target.value as FuelPolicy,
                  })
                }
              >
                <option value="included">Fuel included</option>
                <option value="extra">Fuel extra</option>
                <option value="customer">Customer fuels</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input
                type="checkbox"
                checked={form.includesDriver}
                onChange={(e) =>
                  setForm({ ...form, includesDriver: e.target.checked })
                }
              />
              Driver included
            </label>
            <label className="grid gap-1 text-sm md:col-span-2">
              <span>Description</span>
              <textarea
                className="field"
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span>Photo URL (optional)</span>
              <input
                className="field"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="/rentals/car.jpg"
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span>Second photo URL</span>
              <input
                className="field"
                value={form.imageUrl2}
                onChange={(e) => setForm({ ...form, imageUrl2: e.target.value })}
              />
            </label>
            <div className="flex gap-2 md:col-span-2">
              <button type="submit" className="btn-primary">
                {form.id ? "Submit update" : "Submit for approval"}
              </button>
              {form.id ? (
                <button
                  type="button"
                  className="rounded-full border border-sea/20 px-4 py-2 text-sm"
                  onClick={() => setForm(emptyForm)}
                >
                  Cancel edit
                </button>
              ) : null}
            </div>
          </form>

          <div className="grid gap-4 sm:grid-cols-2">
            {vehicles.map((v) => (
              <article
                key={v.id}
                className="overflow-hidden rounded-xl border border-sea/10 bg-white/70"
              >
                <VehicleArt
                  title={v.title}
                  vehicleType={v.vehicleType}
                  imageUrl={v.imageUrl}
                  size="sm"
                />
                <div className="space-y-2 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-medium">{v.title}</h3>
                    <StatusBadge status={v.status} label={v.status} />
                  </div>
                  <p className="text-xs text-ink/55">
                    {vehicleTypeLabel[v.vehicleType]} · {v.seats} seats ·{" "}
                    {formatINR(v.ratePerKm)}/km · min {formatINR(v.minCharge)}
                  </p>
                  {v.rejectionReason ? (
                    <p className="text-xs text-spice">{v.rejectionReason}</p>
                  ) : null}
                  <div className="flex flex-wrap gap-2 text-xs">
                    <button
                      type="button"
                      className="font-semibold text-sea"
                      onClick={() =>
                        setForm({
                          id: v.id,
                          title: v.title,
                          vehicleType: v.vehicleType,
                          description: v.description,
                          seats: String(v.seats),
                          ratePerKm: String(v.ratePerKm),
                          minCharge: String(v.minCharge),
                          includesDriver: v.includesDriver,
                          fuelPolicy: v.fuelPolicy,
                          imageUrl: v.imageUrl.startsWith("/rentals/")
                            ? ""
                            : v.imageUrl,
                          imageUrl2: v.imageUrl2,
                          baseLocation: v.baseLocation,
                        })
                      }
                    >
                      Edit
                    </button>
                    {v.status === "approved" && (
                      <button
                        type="button"
                        className="font-semibold text-spice"
                        onClick={() => void togglePause(v.id, true)}
                      >
                        Pause
                      </button>
                    )}
                    {v.status === "paused" && (
                      <button
                        type="button"
                        className="font-semibold text-lagoon"
                        onClick={() => void togglePause(v.id, false)}
                      >
                        Resume
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!vehicles.length && (
            <div className="dash-empty">No vehicles yet — add your first listing above.</div>
          )}
        </>
      )}

      {view === "bookings" && (
        <div className="space-y-3">
          {bookings.map((b) => (
            <article
              key={b.id}
              className="rounded-xl border border-sea/10 bg-white/70 p-4 text-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-display text-lg">{b.vehicleTitle}</p>
                  <p className="text-ink/55">
                    {new Date(b.pickupAt).toLocaleString("en-IN")} ·{" "}
                    {formatINR(b.estimatedFare)}
                  </p>
                </div>
                <StatusBadge status={b.status} label={b.status} />
              </div>
              <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                <div>
                  <dt className="text-ink/45">Customer</dt>
                  <dd>
                    {b.customerName}
                    {b.customerPhone ? ` · ${b.customerPhone}` : ""}
                    {b.customerEmail ? ` · ${b.customerEmail}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink/45">Passengers</dt>
                  <dd>{b.passengers}</dd>
                </div>
                <div>
                  <dt className="text-ink/45">Pickup</dt>
                  <dd>
                    {b.pickupAddress}
                    {b.pickupPoint ? ` (${b.pickupPoint})` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink/45">Destination</dt>
                  <dd>{b.dropDestination}</dd>
                </div>
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                {b.status === "requested" && (
                  <>
                    <button
                      type="button"
                      className="btn-primary !py-1.5 !text-xs"
                      onClick={() => void updateBooking(b.id, "accepted")}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      className="rounded-full border border-spice/30 px-3 py-1.5 text-xs text-spice"
                      onClick={() => void updateBooking(b.id, "rejected")}
                    >
                      Reject
                    </button>
                  </>
                )}
                {b.status === "accepted" && (
                  <button
                    type="button"
                    className="btn-primary !py-1.5 !text-xs"
                    onClick={() => void updateBooking(b.id, "completed")}
                  >
                    Mark completed
                  </button>
                )}
              </div>
            </article>
          ))}
          {!bookings.length && (
            <div className="dash-empty">No rental bookings yet.</div>
          )}
        </div>
      )}
    </div>
  );
}
