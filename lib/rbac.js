/**
 * Role-Based Access Control (RBAC) Configuration
 * Strictly 3 roles: admin, manager, employee (NO super admin).
 */

export const ROLES = {
  ADMIN: "admin",
  MANAGER: "manager",
  EMPLOYEE: "employee",
};

export const ROLE_META = {
  admin: {
    id: "admin",
    label: "Admin",
    description: "Organization dashboard for live GPS map, attendance, location history, visits & settings.",
    homeRoute: "/admin",
    badgeClass: "bg-[#1B5139] text-white",
  },
  manager: {
    id: "manager",
    label: "Manager",
    description: "Team supervision for live GPS map, attendance, location history & field visits.",
    homeRoute: "/manager",
    badgeClass: "bg-[#2E8B3D] text-white",
  },
  employee: {
    id: "employee",
    label: "Employee",
    description: "Mobile PWA for attendance check-in, live GPS sharing & field visits.",
    homeRoute: "/employee",
    badgeClass: "bg-[#E2F4E5] text-[#1B5139]",
  },
};
