"use client";

import React from "react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

export default function ManagerLayout({ children }) {
  return (
    <RoleGuard allowedRoles={["manager"]}>
      <DashboardShell role="manager">{children}</DashboardShell>
    </RoleGuard>
  );
}
