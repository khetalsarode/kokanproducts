import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { listPublicVehicles } from "@/lib/vehicleRentals";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const vehicles = await listPublicVehicles({
    vehicleType: searchParams.get("type") || undefined,
    q: searchParams.get("q") || undefined,
  });
  return NextResponse.json(
    { vehicles },
    { headers: { "cache-control": "public, max-age=30" } },
  );
}
