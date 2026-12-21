"use client";

import Image from "next/image";
import { useState } from "react";

export default function AthleteAvatar({
  athleteId,
  name,
  photoPath,
  size = 64,
}: {
  athleteId: number;
  name: string;
  photoPath?: string | null;
  size?: number;
}) {
  const [failedPath, setFailedPath] =
    useState<string | null>(null);

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  const showPhoto =
    Boolean(photoPath) &&
    failedPath !== photoPath;

  return (
    <div
      style={{
        width: size,
        height: size,
      }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-700 bg-blue-950"
    >
      {showPhoto ? (
        <Image
          src={`/v2/atlet/${athleteId}/foto?v=${encodeURIComponent(photoPath ?? "")}`}
          alt={`Foto ${name}`}
          width={size}
          height={size}
          unoptimized
          className="h-full w-full object-cover"
          onError={() => setFailedPath(photoPath ?? null)}
        />
      ) : (
        <span
          className="font-bold text-blue-300"
          style={{ fontSize: size * 0.33 }}
        >
          {initials}
        </span>
      )}
    </div>
  );
}