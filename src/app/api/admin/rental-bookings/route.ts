import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { listBookingsForActor } from "@/lib/vehicleRentals";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const user = await requireUser(["admin"]);
  if (user instanceof NextResponse) return user;
  const bookings = await listBookingsForActor({
    role: "admin",
    userId: user.id,
  });
  return NextResponse.json(
    { bookings },
    { headers: { "cache-control": "private, no-store" } },
  );
}
