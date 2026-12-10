export const VEHICLE_TYPES = [
  "car",
  "bike",
  "auto",
  "tempo",
  "bus",
  "other",
] as const;

export type VehicleType = (typeof VEHICLE_TYPES)[number];

export type FuelPolicy = "included" | "extra" | "customer";

export type VehicleStatus =
  | "pending_approval"
  | "approved"
  | "rejected"
  | "paused";

export type BookingStatus =
  | "requested"
  | "accepted"
  | "rejected"
  | "completed"
  | "cancelled";

export type RentalVehicle = {
  id: string;
  sellerUserId: string;
  sellerName?: string;
  shopName?: string;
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
  status: VehicleStatus;
  rejectionReason: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type RentalBooking = {
  id: string;
  vehicleId: string;
  vehicleTitle?: string;
  vehicleType?: VehicleType;
  sellerUserId: string;
  sellerName?: string;
  shopName?: string;
  customerUserId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  pickupAddress: string;
  pickupPoint: string;
  dropDestination: string;
  passengers: number;
  pickupAt: string;
  distanceKm: number;
  estimatedFare: number;
  ratePerKm: number;
  minCharge: number;
  includesDriver: boolean;
  fuelPolicy: FuelPolicy;
  status: BookingStatus;
  sellerNotes: string;
  rejectionReason: string;
  createdAt: string;
  updatedAt: string;
};

const DEFAULT_IMAGES: Record<VehicleType, string> = {
  car: "/rentals/car.jpg",
  bike: "/rentals/bike.jpg",
  auto: "/rentals/auto.jpg",
  tempo: "/rentals/tempo.jpg",
  bus: "/rentals/bus.jpg",
  other: "/rentals/car.jpg",
};

export function defaultVehicleImage(type: VehicleType): string {
  return DEFAULT_IMAGES[type] || DEFAULT_IMAGES.car;
}

export function estimateFare(
  distanceKm: number,
  ratePerKm: number,
  minCharge: number,
): number {
  const distance = Math.max(0, Number(distanceKm) || 0);
  const rate = Math.max(0, Number(ratePerKm) || 0);
  const min = Math.max(0, Number(minCharge) || 0);
  return Math.round(Math.max(min, distance * rate));
}

export const vehicleTypeLabel: Record<VehicleType, string> = {
  car: "Car",
  bike: "Bike",
  auto: "Auto",
  tempo: "Tempo",
  bus: "Bus",
  other: "Other",
};
