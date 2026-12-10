"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { formatINR } from "@/lib/format";
import type { RentalBooking } from "@/lib/vehicleRentalTypes";

export default function CustomerRentalBookingsPage() {
  const { customer, ready } = useAuth();
  const router = useRouter();
  const [bookings, setBookings] = useState<RentalBooking[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/rentals/bookings", { cache: "no-store" });
    if (res.status === 401) {
      router.replace("/customer/login?next=/rentals/bookings");
      return;
    }
    if (!res.ok) return;
    const data = (await res.json()) as { bookings?: RentalBooking[] };
    setBookings(data.bookings || []);
  }, [router]);

  useEffect(() => {
    if (!ready) return;
    if (!customer) {
      router.replace("/customer/login?next=/rentals/bookings");
      return;
    }
    if (customer.role !== "customer") {
      router.replace("/");
      return;
    }
    void load();
  }, [ready, customer, router, load]);

  async function cancelBooking(id: string) {
    const res = await fetch("/api/rentals/bookings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, action: "cancel" }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setMsg(res.ok ? "Booking cancelled." : data.error || "Could not cancel.");
    await load();
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ink">Your rental bookings</h1>
          <p className="mt-2 text-sm text-ink/55">
            Track requests, acceptances, and trip details.
          </p>
        </div>
        <Link href="/rentals" className="text-sm font-medium text-sea hover:underline">
          Browse vehicles
        </Link>
      </div>
      {msg && (
        <p className="mb-4 rounded-xl border border-lagoon/20 bg-lagoon/5 px-3 py-2 text-sm">
          {msg}
        </p>
      )}
      {!bookings.length ? (
        <div className="rounded-2xl border border-sea/15 bg-white/60 px-6 py-12 text-center text-ink/60">
          No bookings yet.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <article
              key={b.id}
              className="rounded-2xl border border-sea/10 bg-white/70 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl">
                    {b.vehicleTitle || "Vehicle"}
                  </h2>
                  <p className="text-sm text-ink/55">
                    {b.shopName || b.sellerName} ·{" "}
                    {new Date(b.pickupAt).toLocaleString("en-IN")}
                  </p>
                </div>
                <StatusBadge status={b.status} label={b.status} />
              </div>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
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
                <div>
                  <dt className="text-ink/45">Passengers</dt>
                  <dd>{b.passengers}</dd>
                </div>
                <div>
                  <dt className="text-ink/45">Estimate</dt>
                  <dd>
                    {formatINR(b.estimatedFare)} · {b.distanceKm} km
                  </dd>
                </div>
              </dl>
              {b.rejectionReason ? (
                <p className="mt-2 text-sm text-spice">Reason: {b.rejectionReason}</p>
              ) : null}
              {b.status === "requested" && (
                <button
                  type="button"
                  className="mt-3 text-sm font-medium text-spice hover:underline"
                  onClick={() => void cancelBooking(b.id)}
                >
                  Cancel request
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
