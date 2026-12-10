"use client";

import Image from "next/image";
import { useState } from "react";
import {
  defaultVehicleImage,
  type VehicleType,
} from "@/lib/vehicleRentalTypes";

export function VehicleArt({
  title,
  vehicleType,
  imageUrl,
  className = "",
  size = "md",
}: {
  title: string;
  vehicleType: VehicleType;
  imageUrl?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims = {
    sm: "h-24 w-full",
    md: "h-44 w-full",
    lg: "h-72 w-full",
  }[size];
  const fallback = defaultVehicleImage(vehicleType);
  const [src, setSrc] = useState(imageUrl || fallback);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-sea/20 via-mist to-lagoon/30 ${dims} ${className}`}
        aria-hidden
      >
        <div className="absolute inset-0 flex items-center justify-center text-sm font-medium uppercase tracking-widest text-sea/70">
          {vehicleType}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-mist/40 ${dims} ${className}`}>
      <Image
        src={src}
        alt={title}
        fill
        sizes="(max-width: 768px) 100vw, 33vw"
        className="object-cover transition duration-500 group-hover:scale-[1.03]"
        onError={() => {
          if (src !== fallback) {
            setSrc(fallback);
          } else {
            setFailed(true);
          }
        }}
      />
    </div>
  );
}
