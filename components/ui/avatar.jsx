import React from "react";
import Image from "next/image";
import { cn, getInitials } from "@/lib/utils";

const AVATAR_TONES = [
  "bg-[#1B5139] text-white",
  "bg-[#2E8B3D] text-white",
  "bg-[#D9EFE0] text-[#1B5139]",
  "bg-[#246648] text-white",
  "bg-[#E3F1D8] text-[#285E2B]",
];

export function Avatar({ name = "User", src, size = "md", online = false, className }) {
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base",
    xl: "h-16 w-16 text-lg",
  };

  const pxSize = { sm: 32, md: 40, lg: 48, xl: 64 }[size] || 40;
  const hash = name.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const tone = AVATAR_TONES[hash % AVATAR_TONES.length];

  return (
    <div className={cn("relative inline-flex shrink-0", className)}>
      {src ? (
        <Image
          src={src}
          alt={name}
          width={pxSize}
          height={pxSize}
          unoptimized
          className={cn("rounded-full object-cover ring-2 ring-white shadow-xs", sizes[size])}
        />
      ) : (
        <div
          className={cn(
            "rounded-full flex items-center justify-center font-semibold ring-2 ring-white shadow-xs",
            tone,
            sizes[size]
          )}
        >
          {getInitials(name)}
        </div>
      )}
      {online && (
        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-[#3BB54A] ring-2 ring-white" />
      )}
    </div>
  );
}
