import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import {
  cancelCustomerBooking,
  createBooking,
  listBookingsForActor,
} from "@/lib/vehicleRentals";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const user = await requireUser(["customer"]);
  if (user instanceof NextResponse) return user;
  const bookings = await listBookingsForActor({
    role: "customer",
    userId: user.id,
  });
  return NextResponse.json(
    { bookings },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  await ensureSeeded();
  const user = await requireUser(["customer"]);
  if (user instanceof NextResponse) return user;

  const body = (await request.json()) as {
    vehicleId?: string;
    pickupAddress?: string;
    pickupPoint?: string;
    dropDestination?: string;
    passengers?: number;
    pickupAt?: string;
    distanceKm?: number;
  };

  const result = await createBooking({
    customerUserId: user.id,
    customerName: user.name,
    customerPhone: user.phone || "",
    customerEmail: user.email || "",
    vehicleId: (body.vehicleId || "").trim(),
    pickupAddress: body.pickupAddress || "",
    pickupPoint: body.pickupPoint || "",
    dropDestination: body.dropDestination || "",
    passengers: Number(body.passengers) || 1,
    pickupAt: body.pickupAt || "",
    distanceKm: Number(body.distanceKm) || 0,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json(
    { ok: true, booking: result.booking },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function PATCH(request: Request) {
  await ensureSeeded();
  const user = await requireUser(["customer"]);
  if (user instanceof NextResponse) return user;
  const body = (await request.json()) as { id?: string; action?: string };
  if (body.action !== "cancel" || !body.id) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const result = await cancelCustomerBooking({
    customerUserId: user.id,
    bookingId: body.id,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json(
    { ok: true },
    { headers: { "cache-control": "private, no-store" } },
  );
}
