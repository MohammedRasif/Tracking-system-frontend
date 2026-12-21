"use client";

import React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type = "text", ...props }) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-md border border-[#1B5139]/18 bg-white/95 px-3.5 py-2 text-[15px] text-[#14221A] placeholder:text-[#748B7F] shadow-[inset_0_1px_2px_rgba(27,81,57,0.04)] transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2E8B3D]/30 focus:border-[#1B5139] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }) {
  return (
    <textarea
      className={cn(
        "flex min-h-[92px] w-full rounded-md border border-[#1B5139]/18 bg-white/95 px-3.5 py-2.5 text-[15px] text-[#14221A] placeholder:text-[#748B7F] shadow-[inset_0_1px_2px_rgba(27,81,57,0.04)] transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2E8B3D]/30 focus:border-[#1B5139] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }) {
  return (
    <label
      className={cn("text-sm font-semibold text-[#2A4235] block mb-1.5 tracking-tight", className)}
      {...props}
    />
  );
}
