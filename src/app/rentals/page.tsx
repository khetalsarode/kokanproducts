"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { VehicleArt } from "@/components/VehicleArt";
import { formatINR } from "@/lib/format";
import {
  VEHICLE_TYPES,
  type RentalVehicle,
  type VehicleType,
} from "@/lib/vehicleRentalTypes";

const typeLabel: Record<VehicleType, string> = {
  car: "Cars",
  bike: "Bikes",
  auto: "Autos",
  tempo: "Tempos",
  bus: "Buses",
  other: "Other",
};

export default function RentalsPage() {
  const [vehicles, setVehicles] = useState<RentalVehicle[]>([]);
  const [type, setType] = useState<string>("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (type !== "all") params.set("type", type);
    if (q.trim()) params.set("q", q.trim());
    setLoading(true);
    void fetch(`/api/rentals/vehicles?${params.toString()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { vehicles?: RentalVehicle[] }) => {
        setVehicles(data.vehicles || []);
      })
      .finally(() => setLoading(false));
  }, [type, q]);

  const filters = useMemo(
    () => [{ id: "all", label: "All" }, ...VEHICLE_TYPES.map((t) => ({ id: t, label: typeLabel[t] }))],
    [],
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-8 max-w-2xl">
        <p className="text-sm uppercase tracking-[0.2em] text-sea/70">Vehicle rentals</p>
        <h1 className="mt-2 font-display text-4xl text-ink sm:text-5xl">
          Rent a ride across Konkan
        </h1>
        <p className="mt-3 text-ink/65">
          Cars, bikes, autos, tempos, and buses from local owners — see per-km
          rates, minimum fare, driver and fuel options, then book pickup and drop.
        </p>
      </header>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          className="field max-w-md"
          placeholder="Search by vehicle or place…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setType(f.id)}
              className={`rounded-full px-3 py-1.5 text-sm transition ${
                type === f.id
                  ? "bg-sea text-foam"
                  : "bg-white/70 text-ink/70 hover:text-sea"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-ink/55">Loading vehicles…</p>
      ) : vehicles.length === 0 ? (
        <div className="rounded-2xl border border-sea/15 bg-white/60 px-6 py-12 text-center text-ink/60">
          No rental vehicles match right now. Check back soon.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((v) => (
            <Link
              key={v.id}
              href={`/rentals/${v.id}`}
              className="group overflow-hidden rounded-2xl border border-sea/10 bg-white/70 shadow-sm transition hover:border-sea/30"
            >
              <VehicleArt
                title={v.title}
                vehicleType={v.vehicleType}
                imageUrl={v.imageUrl}
              />
              <div className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-xl text-ink">{v.title}</h2>
                  <span className="shrink-0 rounded-full bg-mist/80 px-2 py-0.5 text-xs uppercase tracking-wide text-sea">
                    {v.vehicleType}
                  </span>
                </div>
                <p className="text-sm text-ink/55">
                  {v.baseLocation || "Konkan"} · {v.seats} seats ·{" "}
                  {v.shopName || v.sellerName || "Local owner"}
                </p>
                <p className="text-sm text-ink/80">
                  <strong>{formatINR(v.ratePerKm)}</strong>/km
                  <span className="text-ink/45"> · min </span>
                  {formatINR(v.minCharge)}
                </p>
                <p className="text-xs text-ink/50">
                  Driver: {v.includesDriver ? "included" : "self-drive"} · Fuel:{" "}
                  {v.fuelPolicy}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      <p className="mt-8 text-sm text-ink/55">
        Already booked?{" "}
        <Link href="/rentals/bookings" className="font-medium text-sea hover:underline">
          View your rental bookings
        </Link>
      </p>
    </main>
  );
}
