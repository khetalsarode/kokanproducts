import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { estimateFare, getPublicVehicle } from "@/lib/vehicleRentals";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await ensureSeeded();
  const { id } = await context.params;
  const vehicle = await getPublicVehicle(id);
  if (!vehicle) {
    return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  }
  return NextResponse.json(
    {
      vehicle,
      estimateExample: {
        km10: estimateFare(10, vehicle.ratePerKm, vehicle.minCharge),
        km50: estimateFare(50, vehicle.ratePerKm, vehicle.minCharge),
      },
    },
    { headers: { "cache-control": "public, max-age=30" } },
  );
}
