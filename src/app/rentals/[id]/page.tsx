"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { VehicleArt } from "@/components/VehicleArt";
import { useAuth } from "@/context/AuthContext";
import { formatINR } from "@/lib/format";
import {
  estimateFare,
  type RentalVehicle,
} from "@/lib/vehicleRentalTypes";

export default function RentalVehicleDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { customer, ready } = useAuth();
  const [vehicle, setVehicle] = useState<RentalVehicle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    pickupAddress: "",
    pickupPoint: "",
    dropDestination: "",
    passengers: "2",
    pickupAt: "",
    distanceKm: "20",
  });

  useEffect(() => {
    if (!params?.id) return;
    void fetch(`/api/rentals/vehicles/${params.id}`, { cache: "no-store" })
      .then(async (r) => {
        const data = (await r.json()) as {
          vehicle?: RentalVehicle;
          error?: string;
        };
        if (!r.ok) {
          setError(data.error || "Vehicle not found.");
          return;
        }
        setVehicle(data.vehicle || null);
      })
      .catch(() => setError("Could not load vehicle."));
  }, [params?.id]);

  const estimated = useMemo(() => {
    if (!vehicle) return 0;
    return estimateFare(
      Number(form.distanceKm) || 0,
      vehicle.ratePerKm,
      vehicle.minCharge,
    );
  }, [vehicle, form.distanceKm]);

  async function onBook(e: FormEvent) {
    e.preventDefault();
    if (!ready) return;
    if (!customer) {
      router.push(`/customer/login?next=/rentals/${params.id}`);
      return;
    }
    if (customer.role !== "customer") {
      setMsg("Only customer accounts can book rentals.");
      return;
    }
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/rentals/bookings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        vehicleId: params.id,
        pickupAddress: form.pickupAddress,
        pickupPoint: form.pickupPoint,
        dropDestination: form.dropDestination,
        passengers: Number(form.passengers) || 1,
        pickupAt: form.pickupAt,
        distanceKm: Number(form.distanceKm) || 0,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    if (!res.ok) {
      setMsg(data.error || "Could not create booking.");
      return;
    }
    router.push("/rentals/bookings");
  }

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-ink/65">{error}</p>
        <Link href="/rentals" className="mt-4 inline-block text-sea hover:underline">
          Back to rentals
        </Link>
      </main>
    );
  }

  if (!vehicle) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-ink/55">Loading…</main>
    );
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2">
      <div>
        <Link href="/rentals" className="text-sm text-sea hover:underline">
          ← All rentals
        </Link>
        <div className="mt-4 overflow-hidden rounded-2xl border border-sea/10">
          <VehicleArt
            title={vehicle.title}
            vehicleType={vehicle.vehicleType}
            imageUrl={vehicle.imageUrl}
            size="lg"
          />
        </div>
        <h1 className="mt-5 font-display text-4xl text-ink">{vehicle.title}</h1>
        <p className="mt-2 text-ink/60">
          {vehicle.baseLocation || "Konkan"} · {vehicle.seats} seats ·{" "}
          {vehicle.shopName || vehicle.sellerName}
        </p>
        <p className="mt-4 text-ink/75">{vehicle.description}</p>
        <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-white/70 p-3">
            <dt className="text-ink/45">Per km</dt>
            <dd className="font-medium">{formatINR(vehicle.ratePerKm)}</dd>
          </div>
          <div className="rounded-xl bg-white/70 p-3">
            <dt className="text-ink/45">Minimum fare</dt>
            <dd className="font-medium">{formatINR(vehicle.minCharge)}</dd>
          </div>
          <div className="rounded-xl bg-white/70 p-3">
            <dt className="text-ink/45">Driver</dt>
            <dd className="font-medium">
              {vehicle.includesDriver ? "Included" : "Self-drive"}
            </dd>
          </div>
          <div className="rounded-xl bg-white/70 p-3">
            <dt className="text-ink/45">Fuel</dt>
            <dd className="font-medium capitalize">{vehicle.fuelPolicy}</dd>
          </div>
        </dl>
      </div>

      <form
        onSubmit={onBook}
        className="h-fit space-y-3 rounded-2xl border border-sea/15 bg-white/70 p-5"
      >
        <h2 className="font-display text-2xl text-ink">Book this vehicle</h2>
        <p className="text-sm text-ink/55">
          Estimated fare updates from your trip distance (max of minimum fare or
          km × rate).
        </p>
        <label className="grid gap-1 text-sm">
          <span className="text-ink/70">Pickup address</span>
          <input
            className="field"
            required
            value={form.pickupAddress}
            onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink/70">Pickup point (landmark)</span>
          <input
            className="field"
            value={form.pickupPoint}
            onChange={(e) => setForm({ ...form, pickupPoint: e.target.value })}
            placeholder="Station gate, hotel lobby…"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink/70">Where to go (destination)</span>
          <input
            className="field"
            required
            value={form.dropDestination}
            onChange={(e) =>
              setForm({ ...form, dropDestination: e.target.value })
            }
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="text-ink/70">Passengers</span>
            <input
              className="field"
              type="number"
              min={1}
              max={vehicle.seats}
              required
              value={form.passengers}
              onChange={(e) => setForm({ ...form, passengers: e.target.value })}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="text-ink/70">Distance (km)</span>
            <input
              className="field"
              type="number"
              min={1}
              step="0.1"
              required
              value={form.distanceKm}
              onChange={(e) => setForm({ ...form, distanceKm: e.target.value })}
            />
          </label>
        </div>
        <label className="grid gap-1 text-sm">
          <span className="text-ink/70">Pickup date & time</span>
          <input
            className="field"
            type="datetime-local"
            required
            value={form.pickupAt}
            onChange={(e) => setForm({ ...form, pickupAt: e.target.value })}
          />
        </label>
        <div className="rounded-xl border border-lagoon/20 bg-lagoon/5 px-3 py-2 text-sm">
          Estimated fare: <strong>{formatINR(estimated)}</strong>
        </div>
        {msg && <p className="text-sm text-spice">{msg}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? "Booking…" : customer ? "Request booking" : "Sign in to book"}
        </button>
        <p className="text-xs text-ink/45">
          Your name and contact from your customer account are shared with the
          vehicle owner after you book.
        </p>
      </form>
    </main>
  );
}
