"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { formatINR } from "@/lib/format";
import type { RentalBooking, RentalVehicle } from "@/lib/vehicleRentalTypes";

export function AdminVehiclesPanel({
  onMessage,
}: {
  onMessage: (msg: string) => void;
}) {
  const [vehicles, setVehicles] = useState<RentalVehicle[]>([]);
  const [bookings, setBookings] = useState<RentalBooking[]>([]);
  const [view, setView] = useState<"vehicles" | "bookings">("vehicles");

  const load = useCallback(async () => {
    const [v, b] = await Promise.all([
      fetch("/api/admin/vehicles", { cache: "no-store" }),
      fetch("/api/admin/rental-bookings", { cache: "no-store" }),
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

  async function setStatus(
    id: string,
    status: "approved" | "rejected" | "paused",
  ) {
    let reason = "";
    if (status === "rejected") {
      reason = window.prompt("Rejection reason") || "";
    }
    const res = await fetch("/api/admin/vehicles", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status, reason }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      vehicles?: RentalVehicle[];
    };
    if (!res.ok) {
      onMessage(data.error || "Update failed.");
      return;
    }
    if (data.vehicles) setVehicles(data.vehicles);
    onMessage(`Vehicle ${status}.`);
  }

  const pending = vehicles.filter((v) => v.status === "pending_approval").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`rounded-full px-3 py-1.5 text-sm ${view === "vehicles" ? "bg-sea text-foam" : "bg-white/70"}`}
          onClick={() => setView("vehicles")}
        >
          Vehicles{pending ? ` (${pending} pending)` : ""}
        </button>
        <button
          type="button"
          className={`rounded-full px-3 py-1.5 text-sm ${view === "bookings" ? "bg-sea text-foam" : "bg-white/70"}`}
          onClick={() => setView("bookings")}
        >
          Bookings ({bookings.length})
        </button>
      </div>

      {view === "vehicles" ? (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Vehicle</th>
                <th>Seller</th>
                <th>Rates</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v.id}>
                  <td>
                    <p className="font-medium">{v.title}</p>
                    <p className="text-xs text-ink/45">
                      {v.vehicleType} · {v.seats} seats · {v.baseLocation}
                    </p>
                  </td>
                  <td>
                    <p>{v.shopName || v.sellerName}</p>
                    <p className="text-xs text-ink/45">{v.sellerName}</p>
                  </td>
                  <td className="text-sm">
                    {formatINR(v.ratePerKm)}/km
                    <br />
                    min {formatINR(v.minCharge)}
                  </td>
                  <td>
                    <StatusBadge status={v.status} label={v.status} />
                    {v.rejectionReason ? (
                      <p className="mt-1 text-xs text-spice">{v.rejectionReason}</p>
                    ) : null}
                  </td>
                  <td className="space-x-2 text-xs">
                    {v.status !== "approved" && (
                      <button
                        type="button"
                        className="font-semibold text-sea"
                        onClick={() => void setStatus(v.id, "approved")}
                      >
                        Approve
                      </button>
                    )}
                    {v.status === "pending_approval" && (
                      <button
                        type="button"
                        className="font-semibold text-spice"
                        onClick={() => void setStatus(v.id, "rejected")}
                      >
                        Reject
                      </button>
                    )}
                    {v.status === "approved" && (
                      <button
                        type="button"
                        className="font-semibold text-spice"
                        onClick={() => void setStatus(v.id, "paused")}
                      >
                        Pause
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!vehicles.length && (
            <div className="dash-empty">No rental vehicles submitted yet.</div>
          )}
        </div>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Booking</th>
                <th>Customer</th>
                <th>Trip</th>
                <th>Fare</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td>
                    <p className="font-medium">{b.vehicleTitle}</p>
                    <p className="text-xs text-ink/45">
                      {b.shopName || b.sellerName}
                    </p>
                  </td>
                  <td className="text-sm">
                    {b.customerName}
                    <br />
                    <span className="text-xs text-ink/45">
                      {b.customerPhone || b.customerEmail}
                    </span>
                  </td>
                  <td className="text-sm">
                    {b.pickupAddress} → {b.dropDestination}
                    <br />
                    <span className="text-xs text-ink/45">
                      {new Date(b.pickupAt).toLocaleString("en-IN")} ·{" "}
                      {b.passengers} pax
                    </span>
                  </td>
                  <td className="text-sm">
                    {formatINR(b.estimatedFare)}
                    <br />
                    <span className="text-xs text-ink/45">{b.distanceKm} km</span>
                  </td>
                  <td>
                    <StatusBadge status={b.status} label={b.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!bookings.length && (
            <div className="dash-empty">No rental bookings yet.</div>
          )}
        </div>
      )}
    </div>
  );
}
