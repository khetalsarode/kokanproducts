import { newId } from "@/lib/auth";
import { sql } from "@/lib/db";

import {
  VEHICLE_TYPES,
  defaultVehicleImage,
  estimateFare,
  type BookingStatus,
  type FuelPolicy,
  type RentalBooking,
  type RentalVehicle,
  type VehicleStatus,
  type VehicleType,
} from "@/lib/vehicleRentalTypes";

export {
  VEHICLE_TYPES,
  defaultVehicleImage,
  estimateFare,
  type BookingStatus,
  type FuelPolicy,
  type RentalBooking,
  type RentalVehicle,
  type VehicleStatus,
  type VehicleType,
} from "@/lib/vehicleRentalTypes";

function iso(value: Date | string | null | undefined): string {
  if (!value) return new Date().toISOString();
  return typeof value === "string" ? value : value.toISOString();
}

function num(value: string | number | null | undefined): number {
  return Number(value ?? 0);
}

type VehicleRow = {
  id: string;
  seller_user_id: string;
  seller_name?: string | null;
  shop_name?: string | null;
  title: string;
  vehicle_type: string;
  description: string;
  seats: number;
  rate_per_km: string | number;
  min_charge: string | number;
  includes_driver: boolean;
  fuel_policy: string;
  image_url: string;
  image_url_2: string;
  base_location: string;
  status: string;
  rejection_reason: string;
  active: boolean;
  created_at: Date | string;
  updated_at: Date | string;
};

type BookingRow = {
  id: string;
  vehicle_id: string;
  vehicle_title?: string | null;
  vehicle_type?: string | null;
  seller_user_id: string;
  seller_name?: string | null;
  shop_name?: string | null;
  customer_user_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  pickup_address: string;
  pickup_point: string;
  drop_destination: string;
  passengers: number;
  pickup_at: Date | string;
  distance_km: string | number;
  estimated_fare: string | number;
  rate_per_km: string | number;
  min_charge: string | number;
  includes_driver: boolean;
  fuel_policy: string;
  status: string;
  seller_notes: string;
  rejection_reason: string;
  created_at: Date | string;
  updated_at: Date | string;
};

export function mapVehicle(row: VehicleRow): RentalVehicle {
  const vehicleType = (VEHICLE_TYPES.includes(row.vehicle_type as VehicleType)
    ? row.vehicle_type
    : "other") as VehicleType;
  return {
    id: row.id,
    sellerUserId: row.seller_user_id,
    sellerName: row.seller_name || undefined,
    shopName: row.shop_name || undefined,
    title: row.title,
    vehicleType,
    description: row.description || "",
    seats: Number(row.seats) || 1,
    ratePerKm: num(row.rate_per_km),
    minCharge: num(row.min_charge),
    includesDriver: Boolean(row.includes_driver),
    fuelPolicy: (row.fuel_policy as FuelPolicy) || "extra",
    imageUrl: row.image_url || defaultVehicleImage(vehicleType),
    imageUrl2: row.image_url_2 || "",
    baseLocation: row.base_location || "",
    status: row.status as VehicleStatus,
    rejectionReason: row.rejection_reason || "",
    active: Boolean(row.active),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export function mapBooking(row: BookingRow): RentalBooking {
  return {
    id: row.id,
    vehicleId: row.vehicle_id,
    vehicleTitle: row.vehicle_title || undefined,
    vehicleType: row.vehicle_type
      ? (row.vehicle_type as VehicleType)
      : undefined,
    sellerUserId: row.seller_user_id,
    sellerName: row.seller_name || undefined,
    shopName: row.shop_name || undefined,
    customerUserId: row.customer_user_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone || "",
    customerEmail: row.customer_email || "",
    pickupAddress: row.pickup_address,
    pickupPoint: row.pickup_point || "",
    dropDestination: row.drop_destination,
    passengers: Number(row.passengers) || 1,
    pickupAt: iso(row.pickup_at),
    distanceKm: num(row.distance_km),
    estimatedFare: num(row.estimated_fare),
    ratePerKm: num(row.rate_per_km),
    minCharge: num(row.min_charge),
    includesDriver: Boolean(row.includes_driver),
    fuelPolicy: (row.fuel_policy as FuelPolicy) || "extra",
    status: row.status as BookingStatus,
    sellerNotes: row.seller_notes || "",
    rejectionReason: row.rejection_reason || "",
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export async function sellerCanManageVehicles(
  sellerUserId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const rows = await sql<{
    approved: boolean | null;
    registration_status: string | null;
    business_category_id: string | null;
  }>(
    `select approved, registration_status, business_category_id
     from seller_profiles where user_id = $1`,
    [sellerUserId],
  );
  const profile = rows[0];
  if (!profile) return { ok: false, error: "Seller profile not found." };
  const approved =
    profile.registration_status === "approved" || profile.approved === true;
  if (!approved) {
    return { ok: false, error: "Seller account pending approval." };
  }
  return { ok: true };
}

export async function listPublicVehicles(input?: {
  vehicleType?: string;
  q?: string;
}): Promise<RentalVehicle[]> {
  const params: unknown[] = [];
  const where = [`v.status = 'approved'`, `v.active = true`];
  if (input?.vehicleType && VEHICLE_TYPES.includes(input.vehicleType as VehicleType)) {
    params.push(input.vehicleType);
    where.push(`v.vehicle_type = $${params.length}`);
  }
  if (input?.q?.trim()) {
    params.push(`%${input.q.trim().toLowerCase()}%`);
    where.push(
      `(lower(v.title) like $${params.length} or lower(v.base_location) like $${params.length} or lower(v.description) like $${params.length})`,
    );
  }
  const rows = await sql<VehicleRow>(
    `select v.*, c.name as seller_name, sp.shop_name
     from rental_vehicles v
     join customers c on c.id = v.seller_user_id
     left join seller_profiles sp on sp.user_id = v.seller_user_id
     where ${where.join(" and ")}
     order by v.updated_at desc`,
    params,
  );
  return rows.map(mapVehicle);
}

export async function getPublicVehicle(
  id: string,
): Promise<RentalVehicle | null> {
  const rows = await sql<VehicleRow>(
    `select v.*, c.name as seller_name, sp.shop_name
     from rental_vehicles v
     join customers c on c.id = v.seller_user_id
     left join seller_profiles sp on sp.user_id = v.seller_user_id
     where v.id = $1 and v.status = 'approved' and v.active = true`,
    [id],
  );
  return rows[0] ? mapVehicle(rows[0]) : null;
}

export async function listSellerVehicles(
  sellerUserId: string,
): Promise<RentalVehicle[]> {
  const rows = await sql<VehicleRow>(
    `select v.*, c.name as seller_name, sp.shop_name
     from rental_vehicles v
     join customers c on c.id = v.seller_user_id
     left join seller_profiles sp on sp.user_id = v.seller_user_id
     where v.seller_user_id = $1
     order by v.updated_at desc`,
    [sellerUserId],
  );
  return rows.map(mapVehicle);
}

export async function listAdminVehicles(status?: string): Promise<RentalVehicle[]> {
  const params: unknown[] = [];
  let where = "";
  if (status && status !== "all") {
    params.push(status);
    where = `where v.status = $1`;
  }
  const rows = await sql<VehicleRow>(
    `select v.*, c.name as seller_name, sp.shop_name
     from rental_vehicles v
     join customers c on c.id = v.seller_user_id
     left join seller_profiles sp on sp.user_id = v.seller_user_id
     ${where}
     order by
       case when v.status = 'pending_approval' then 0 else 1 end,
       v.updated_at desc`,
    params,
  );
  return rows.map(mapVehicle);
}

export async function upsertSellerVehicle(input: {
  sellerUserId: string;
  id?: string;
  title: string;
  vehicleType: VehicleType;
  description: string;
  seats: number;
  ratePerKm: number;
  minCharge: number;
  includesDriver: boolean;
  fuelPolicy: FuelPolicy;
  imageUrl: string;
  imageUrl2: string;
  baseLocation: string;
  pause?: boolean;
}): Promise<{ ok: true; vehicle: RentalVehicle } | { ok: false; error: string }> {
  const gate = await sellerCanManageVehicles(input.sellerUserId);
  if (!gate.ok) return gate;

  const title = input.title.trim();
  if (title.length < 2) return { ok: false, error: "Enter a vehicle title." };
  if (!VEHICLE_TYPES.includes(input.vehicleType)) {
    return { ok: false, error: "Invalid vehicle type." };
  }
  const seats = Math.min(80, Math.max(1, Math.floor(input.seats) || 1));
  const ratePerKm = Math.max(0, Number(input.ratePerKm) || 0);
  const minCharge = Math.max(0, Number(input.minCharge) || 0);
  if (ratePerKm <= 0 && minCharge <= 0) {
    return { ok: false, error: "Set a per-km rate or a minimum charge." };
  }
  const imageUrl =
    input.imageUrl.trim() || defaultVehicleImage(input.vehicleType);
  const imageUrl2 = input.imageUrl2.trim();
  const fuelPolicy: FuelPolicy = ["included", "extra", "customer"].includes(
    input.fuelPolicy,
  )
    ? input.fuelPolicy
    : "extra";

  if (input.id) {
    const existing = await sql<{ id: string; status: string }>(
      `select id, status from rental_vehicles where id = $1 and seller_user_id = $2`,
      [input.id, input.sellerUserId],
    );
    if (!existing[0]) return { ok: false, error: "Vehicle not found." };

    const nextStatus = input.pause
      ? "paused"
      : existing[0].status === "approved" || existing[0].status === "paused"
        ? "pending_approval"
        : "pending_approval";

    await sql(
      `update rental_vehicles set
         title = $1,
         vehicle_type = $2,
         description = $3,
         seats = $4,
         rate_per_km = $5,
         min_charge = $6,
         includes_driver = $7,
         fuel_policy = $8,
         image_url = $9,
         image_url_2 = $10,
         base_location = $11,
         status = $12,
         rejection_reason = '',
         active = true,
         updated_at = now()
       where id = $13 and seller_user_id = $14`,
      [
        title,
        input.vehicleType,
        input.description.trim(),
        seats,
        ratePerKm,
        minCharge,
        input.includesDriver,
        fuelPolicy,
        imageUrl,
        imageUrl2,
        input.baseLocation.trim(),
        input.pause ? "paused" : nextStatus,
        input.id,
        input.sellerUserId,
      ],
    );
    const rows = await listSellerVehicles(input.sellerUserId);
    const vehicle = rows.find((v) => v.id === input.id);
    if (!vehicle) return { ok: false, error: "Could not load vehicle." };
    return { ok: true, vehicle };
  }

  const id = newId();
  await sql(
    `insert into rental_vehicles
       (id, seller_user_id, title, vehicle_type, description, seats,
        rate_per_km, min_charge, includes_driver, fuel_policy,
        image_url, image_url_2, base_location, status, active)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'pending_approval',true)`,
    [
      id,
      input.sellerUserId,
      title,
      input.vehicleType,
      input.description.trim(),
      seats,
      ratePerKm,
      minCharge,
      input.includesDriver,
      fuelPolicy,
      imageUrl,
      imageUrl2,
      input.baseLocation.trim(),
    ],
  );
  const rows = await listSellerVehicles(input.sellerUserId);
  const vehicle = rows.find((v) => v.id === id);
  if (!vehicle) return { ok: false, error: "Could not create vehicle." };
  return { ok: true, vehicle };
}

export async function setSellerVehiclePaused(
  sellerUserId: string,
  vehicleId: string,
  paused: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const rows = await sql<{ id: string; status: string }>(
    `select id, status from rental_vehicles where id = $1 and seller_user_id = $2`,
    [vehicleId, sellerUserId],
  );
  if (!rows[0]) return { ok: false, error: "Vehicle not found." };
  if (paused) {
    if (rows[0].status !== "approved" && rows[0].status !== "paused") {
      return { ok: false, error: "Only approved vehicles can be paused." };
    }
    await sql(
      `update rental_vehicles set status = 'paused', updated_at = now()
       where id = $1 and seller_user_id = $2`,
      [vehicleId, sellerUserId],
    );
  } else {
    if (rows[0].status !== "paused") {
      return { ok: false, error: "Vehicle is not paused." };
    }
    await sql(
      `update rental_vehicles set status = 'approved', updated_at = now()
       where id = $1 and seller_user_id = $2`,
      [vehicleId, sellerUserId],
    );
  }
  return { ok: true };
}

export async function setAdminVehicleStatus(input: {
  vehicleId: string;
  status: "approved" | "rejected" | "paused";
  reason?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const rows = await sql<{ id: string }>(
    `select id from rental_vehicles where id = $1`,
    [input.vehicleId],
  );
  if (!rows[0]) return { ok: false, error: "Vehicle not found." };
  await sql(
    `update rental_vehicles set
       status = $1,
       rejection_reason = $2,
       updated_at = now()
     where id = $3`,
    [
      input.status,
      input.status === "rejected" ? (input.reason || "").trim() : "",
      input.vehicleId,
    ],
  );
  return { ok: true };
}

export async function createBooking(input: {
  customerUserId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  vehicleId: string;
  pickupAddress: string;
  pickupPoint: string;
  dropDestination: string;
  passengers: number;
  pickupAt: string;
  distanceKm: number;
}): Promise<{ ok: true; booking: RentalBooking } | { ok: false; error: string }> {
  const vehicle = await getPublicVehicle(input.vehicleId);
  if (!vehicle) return { ok: false, error: "Vehicle is not available." };

  const pickupAddress = input.pickupAddress.trim();
  const dropDestination = input.dropDestination.trim();
  if (pickupAddress.length < 3) {
    return { ok: false, error: "Enter a pickup address." };
  }
  if (dropDestination.length < 3) {
    return { ok: false, error: "Enter where you want to go." };
  }
  const pickupAt = new Date(input.pickupAt);
  if (Number.isNaN(pickupAt.getTime())) {
    return { ok: false, error: "Enter a valid pickup date and time." };
  }
  if (pickupAt.getTime() < Date.now() - 60_000) {
    return { ok: false, error: "Pickup time must be in the future." };
  }
  const passengers = Math.min(
    vehicle.seats,
    Math.max(1, Math.floor(input.passengers) || 1),
  );
  const distanceKm = Math.max(0, Number(input.distanceKm) || 0);
  if (distanceKm <= 0) {
    return { ok: false, error: "Enter an estimated trip distance in km." };
  }
  const estimatedFare = estimateFare(
    distanceKm,
    vehicle.ratePerKm,
    vehicle.minCharge,
  );
  const id = newId();
  await sql(
    `insert into rental_bookings
       (id, vehicle_id, seller_user_id, customer_user_id,
        customer_name, customer_phone, customer_email,
        pickup_address, pickup_point, drop_destination, passengers, pickup_at,
        distance_km, estimated_fare, rate_per_km, min_charge,
        includes_driver, fuel_policy, status)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'requested')`,
    [
      id,
      vehicle.id,
      vehicle.sellerUserId,
      input.customerUserId,
      input.customerName.trim() || "Customer",
      input.customerPhone.trim(),
      input.customerEmail.trim(),
      pickupAddress,
      input.pickupPoint.trim(),
      dropDestination,
      passengers,
      pickupAt.toISOString(),
      distanceKm,
      estimatedFare,
      vehicle.ratePerKm,
      vehicle.minCharge,
      vehicle.includesDriver,
      vehicle.fuelPolicy,
    ],
  );
  const booking = await getBookingForActor(id, {
    role: "customer",
    userId: input.customerUserId,
  });
  if (!booking) return { ok: false, error: "Could not create booking." };
  return { ok: true, booking };
}

export async function listBookingsForActor(input: {
  role: "customer" | "seller" | "admin";
  userId: string;
}): Promise<RentalBooking[]> {
  if (input.role === "admin") {
    const rows = await sql<BookingRow>(
      `select b.*, v.title as vehicle_title, v.vehicle_type,
              s.name as seller_name, sp.shop_name
       from rental_bookings b
       join rental_vehicles v on v.id = b.vehicle_id
       join customers s on s.id = b.seller_user_id
       left join seller_profiles sp on sp.user_id = b.seller_user_id
       order by b.created_at desc
       limit 300`,
    );
    return rows.map(mapBooking);
  }
  if (input.role === "seller") {
    const rows = await sql<BookingRow>(
      `select b.*, v.title as vehicle_title, v.vehicle_type,
              s.name as seller_name, sp.shop_name
       from rental_bookings b
       join rental_vehicles v on v.id = b.vehicle_id
       join customers s on s.id = b.seller_user_id
       left join seller_profiles sp on sp.user_id = b.seller_user_id
       where b.seller_user_id = $1
       order by b.created_at desc`,
      [input.userId],
    );
    return rows.map(mapBooking);
  }
  const rows = await sql<BookingRow>(
    `select b.*, v.title as vehicle_title, v.vehicle_type,
            s.name as seller_name, sp.shop_name
     from rental_bookings b
     join rental_vehicles v on v.id = b.vehicle_id
     join customers s on s.id = b.seller_user_id
     left join seller_profiles sp on sp.user_id = b.seller_user_id
     where b.customer_user_id = $1
     order by b.created_at desc`,
    [input.userId],
  );
  return rows.map(mapBooking);
}

export async function getBookingForActor(
  bookingId: string,
  actor: { role: "customer" | "seller" | "admin"; userId: string },
): Promise<RentalBooking | null> {
  const rows = await sql<BookingRow>(
    `select b.*, v.title as vehicle_title, v.vehicle_type,
            s.name as seller_name, sp.shop_name
     from rental_bookings b
     join rental_vehicles v on v.id = b.vehicle_id
     join customers s on s.id = b.seller_user_id
     left join seller_profiles sp on sp.user_id = b.seller_user_id
     where b.id = $1`,
    [bookingId],
  );
  const row = rows[0];
  if (!row) return null;
  if (actor.role === "admin") return mapBooking(row);
  if (actor.role === "seller" && row.seller_user_id === actor.userId) {
    return mapBooking(row);
  }
  if (actor.role === "customer" && row.customer_user_id === actor.userId) {
    return mapBooking(row);
  }
  return null;
}

export async function updateSellerBookingStatus(input: {
  sellerUserId: string;
  bookingId: string;
  status: "accepted" | "rejected" | "completed";
  reason?: string;
  notes?: string;
}): Promise<{ ok: true; booking: RentalBooking } | { ok: false; error: string }> {
  const booking = await getBookingForActor(input.bookingId, {
    role: "seller",
    userId: input.sellerUserId,
  });
  if (!booking) return { ok: false, error: "Booking not found." };

  if (input.status === "accepted" || input.status === "rejected") {
    if (booking.status !== "requested") {
      return { ok: false, error: "Only requested bookings can be accepted or rejected." };
    }
  }
  if (input.status === "completed" && booking.status !== "accepted") {
    return { ok: false, error: "Only accepted bookings can be completed." };
  }

  await sql(
    `update rental_bookings set
       status = $1,
       rejection_reason = $2,
       seller_notes = coalesce(nullif($3, ''), seller_notes),
       updated_at = now()
     where id = $4 and seller_user_id = $5`,
    [
      input.status,
      input.status === "rejected" ? (input.reason || "").trim() : "",
      (input.notes || "").trim(),
      input.bookingId,
      input.sellerUserId,
    ],
  );
  const updated = await getBookingForActor(input.bookingId, {
    role: "seller",
    userId: input.sellerUserId,
  });
  if (!updated) return { ok: false, error: "Could not update booking." };
  return { ok: true, booking: updated };
}

export async function cancelCustomerBooking(input: {
  customerUserId: string;
  bookingId: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const booking = await getBookingForActor(input.bookingId, {
    role: "customer",
    userId: input.customerUserId,
  });
  if (!booking) return { ok: false, error: "Booking not found." };
  if (booking.status !== "requested") {
    return { ok: false, error: "Only requested bookings can be cancelled." };
  }
  await sql(
    `update rental_bookings set status = 'cancelled', updated_at = now()
     where id = $1 and customer_user_id = $2`,
    [input.bookingId, input.customerUserId],
  );
  return { ok: true };
}

export async function ensureSampleRentalVehicles(
  sellerUserId: string,
): Promise<void> {
  const count = await sql<{ n: string | number }>(
    `select count(*)::int as n from rental_vehicles where seller_user_id = $1`,
    [sellerUserId],
  );
  if (Number(count[0]?.n ?? 0) > 0) return;

  const samples: {
    title: string;
    type: VehicleType;
    seats: number;
    rate: number;
    min: number;
    location: string;
    description: string;
  }[] = [
    {
      title: "Swift Dzire — Konkan day hire",
      type: "car",
      seats: 4,
      rate: 14,
      min: 800,
      location: "Ratnagiri",
      description:
        "AC hatchback with driver for coastal day trips. Ideal for 2–4 travellers.",
    },
    {
      title: "Activa scooter — local rides",
      type: "bike",
      seats: 2,
      rate: 6,
      min: 300,
      location: "Malvan",
      description: "Self-drive scooter for beaches and local markets. Helmets included.",
    },
    {
      title: "City auto — short hops",
      type: "auto",
      seats: 3,
      rate: 12,
      min: 150,
      location: "Chiplun",
      description: "Metered-style auto with driver for station and market pickups.",
    },
  ];

  for (const s of samples) {
    await sql(
      `insert into rental_vehicles
         (id, seller_user_id, title, vehicle_type, description, seats,
          rate_per_km, min_charge, includes_driver, fuel_policy,
          image_url, base_location, status, active)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'extra',$10,$11,'approved',true)`,
      [
        newId(),
        sellerUserId,
        s.title,
        s.type,
        s.description,
        s.seats,
        s.rate,
        s.min,
        s.type !== "bike",
        defaultVehicleImage(s.type),
        s.location,
      ],
    );
  }
}
