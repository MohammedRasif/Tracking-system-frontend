"use client";

import React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type = "text", ...props }) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-md border border-[#1B5139]/20 bg-white px-3.5 py-2 text-[15px] text-[#14221A] placeholder:text-[#73897D] focus:outline-none focus:ring-2 focus:ring-[#2E8B3D]/35 focus:border-[#1B5139] disabled:cursor-not-allowed disabled:opacity-50",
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
        "flex min-h-[92px] w-full rounded-md border border-[#1B5139]/20 bg-white px-3.5 py-2.5 text-[15px] text-[#14221A] placeholder:text-[#73897D] focus:outline-none focus:ring-2 focus:ring-[#2E8B3D]/35 focus:border-[#1B5139] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }) {
  return (
    <select
      className={cn(
        "flex h-11 w-full rounded-md border border-[#1B5139]/20 bg-white px-3.5 py-2 text-[15px] text-[#14221A] focus:outline-none focus:ring-2 focus:ring-[#2E8B3D]/35 focus:border-[#1B5139]",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Label({ className, ...props }) {
  return (
    <label
      className={cn("text-sm font-semibold text-[#2E4639] block mb-1.5", className)}
      {...props}
    />
  );
}
