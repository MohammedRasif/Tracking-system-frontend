"use client";

import React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-[15px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E8B3D] disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.99]",
  {
    variants: {
      variant: {
        default: "ft-btn-gradient text-white",
        pill: "ft-btn-gradient text-white",
        secondary:
          "bg-gradient-to-r from-[#E5F2E8] to-[#D9ECDD] text-[#1B5139] hover:from-[#D7EAD9] hover:to-[#CAE4CE]",
        outline:
          "border border-[#1B5139]/25 bg-white text-[#14221A] hover:bg-[#EFF7F1] hover:border-[#1B5139]/40",
        ghost: "text-[#14221A] hover:bg-[#E8F3EA]",
        destructive: "bg-gradient-to-r from-red-600 to-red-500 text-white hover:from-red-700 hover:to-red-600",
        success: "bg-gradient-to-r from-[#267A37] to-[#349C45] text-white hover:from-[#1F682E] hover:to-[#2B873A]",
      },
      size: {
        default: "h-11 px-4 py-2",
        sm: "h-9 px-3.5 text-sm",
        lg: "h-12 px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export function Button({ className, variant, size, ...props }) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
