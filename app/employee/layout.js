"use client";

import React from "react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { EmployeeShell } from "@/components/employee/EmployeeShell";

export default function EmployeeLayout({ children }) {
  return (
    <RoleGuard allowedRoles={["employee"]}>
      <EmployeeShell>{children}</EmployeeShell>
    </RoleGuard>
  );
}
