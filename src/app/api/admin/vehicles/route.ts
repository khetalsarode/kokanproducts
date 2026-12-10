import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import {
  listAdminVehicles,
  setAdminVehicleStatus,
} from "@/lib/vehicleRentals";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureSeeded();
  const user = await requireUser(["admin"]);
  if (user instanceof NextResponse) return user;
  const { searchParams } = new URL(request.url);
  const vehicles = await listAdminVehicles(searchParams.get("status") || "all");
  return NextResponse.json(
    { vehicles },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function PATCH(request: Request) {
  await ensureSeeded();
  const user = await requireUser(["admin"]);
  if (user instanceof NextResponse) return user;
  const body = (await request.json()) as {
    id?: string;
    status?: "approved" | "rejected" | "paused";
    reason?: string;
  };
  const id = (body.id || "").trim();
  if (!id || !body.status) {
    return NextResponse.json({ error: "Missing vehicle update." }, { status: 400 });
  }
  const result = await setAdminVehicleStatus({
    vehicleId: id,
    status: body.status,
    reason: body.reason,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  const vehicles = await listAdminVehicles("all");
  return NextResponse.json(
    { ok: true, vehicles },
    { headers: { "cache-control": "private, no-store" } },
  );
}
