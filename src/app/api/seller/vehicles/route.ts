import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import {
  listSellerVehicles,
  setSellerVehiclePaused,
  upsertSellerVehicle,
  type FuelPolicy,
  type VehicleType,
} from "@/lib/vehicleRentals";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const user = await requireUser(["seller"]);
  if (user instanceof NextResponse) return user;
  const vehicles = await listSellerVehicles(user.id);
  return NextResponse.json(
    { vehicles },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  await ensureSeeded();
  const user = await requireUser(["seller"]);
  if (user instanceof NextResponse) return user;
  if (!user.shopApproved) {
    return NextResponse.json(
      { error: "Seller account pending approval." },
      { status: 403 },
    );
  }

  const body = (await request.json()) as Record<string, unknown>;
  const result = await upsertSellerVehicle({
    sellerUserId: user.id,
    id: String(body.id || "").trim() || undefined,
    title: String(body.title || ""),
    vehicleType: String(body.vehicleType || "car") as VehicleType,
    description: String(body.description || ""),
    seats: Number(body.seats) || 4,
    ratePerKm: Number(body.ratePerKm) || 0,
    minCharge: Number(body.minCharge) || 0,
    includesDriver: body.includesDriver !== false,
    fuelPolicy: String(body.fuelPolicy || "extra") as FuelPolicy,
    imageUrl: String(body.imageUrl || ""),
    imageUrl2: String(body.imageUrl2 || ""),
    baseLocation: String(body.baseLocation || ""),
    pause: body.pause === true,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json(
    {
      ok: true,
      vehicle: result.vehicle,
      message:
        result.vehicle.status === "pending_approval"
          ? "Submitted for admin approval."
          : "Vehicle updated.",
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function PATCH(request: Request) {
  await ensureSeeded();
  const user = await requireUser(["seller"]);
  if (user instanceof NextResponse) return user;
  const body = (await request.json()) as {
    id?: string;
    action?: "pause" | "resume";
  };
  const id = (body.id || "").trim();
  if (!id || (body.action !== "pause" && body.action !== "resume")) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const result = await setSellerVehiclePaused(
    user.id,
    id,
    body.action === "pause",
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  const vehicles = await listSellerVehicles(user.id);
  return NextResponse.json(
    { ok: true, vehicles },
    { headers: { "cache-control": "private, no-store" } },
  );
}
