"use client";
import { useState } from "react";
import Image from "next/image";
import { initials } from "@/shared/appearance/model";
export function Avatar({ name, version }: { name: string; version?: string | null }) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span className="avatar">
      {version && failed !== version ? (
        <Image
          unoptimized
          src={`/api/v1/me/photo?v=${encodeURIComponent(version)}`}
          width={64}
          height={64}
          alt=""
          onError={() => setFailed(version)}
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}
