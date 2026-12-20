import React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs sm:text-[13px] font-semibold",
  {
    variants: {
      variant: {
        default: "bg-gradient-to-r from-[#1B5139] to-[#267046] text-white",
        success: "bg-gradient-to-r from-[#E0F5E4] to-[#D2F0D8] text-[#17592F] border border-[#2E8B3D]/25",
        warning: "bg-amber-50 text-amber-800 border border-amber-200",
        danger: "bg-red-50 text-red-700 border border-red-200",
        info: "bg-sky-50 text-sky-700 border border-sky-200",
        secondary: "bg-[#EBF3EC] text-[#3B5245]",
        outline: "border border-[#1B5139]/25 text-[#1B5139] bg-white",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
