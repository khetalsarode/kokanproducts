import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import {
  listBookingsForActor,
  updateSellerBookingStatus,
} from "@/lib/vehicleRentals";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const user = await requireUser(["seller"]);
  if (user instanceof NextResponse) return user;
  const bookings = await listBookingsForActor({
    role: "seller",
    userId: user.id,
  });
  return NextResponse.json(
    { bookings },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function PATCH(request: Request) {
  await ensureSeeded();
  const user = await requireUser(["seller"]);
  if (user instanceof NextResponse) return user;
  const body = (await request.json()) as {
    id?: string;
    status?: "accepted" | "rejected" | "completed";
    reason?: string;
    notes?: string;
  };
  const id = (body.id || "").trim();
  if (!id || !body.status) {
    return NextResponse.json({ error: "Missing booking update." }, { status: 400 });
  }
  const result = await updateSellerBookingStatus({
    sellerUserId: user.id,
    bookingId: id,
    status: body.status,
    reason: body.reason,
    notes: body.notes,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json(
    { ok: true, booking: result.booking },
    { headers: { "cache-control": "private, no-store" } },
  );
}
