"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import { Lock, Mail, ArrowRight, ShieldCheck, Users, Smartphone } from "lucide-react";
import { loginSuccess } from "@/store/slices/authSlice";
import { DEMO_ACCOUNTS } from "@/lib/mockData";
import { ROLE_META } from "@/lib/rbac";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { InstallPwaBanner } from "@/components/pwa/InstallPwaBanner";

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [email, setEmail] = useState("rose@fieldtrack.io");
  const [password, setPassword] = useState("password123");
  const [selectedRole, setSelectedRole] = useState("employee");

  const handleSelectQuickAccount = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setSelectedRole(acc.role);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const matched = DEMO_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase()
    );

    if (!matched) {
      toast.error("Use admin@fieldtrack.io, manager@fieldtrack.io, or rose@fieldtrack.io");
      return;
    }

    const { password: _pw, ...safeUser } = matched;
    dispatch(loginSuccess({ user: safeUser, token: `demo-${safeUser.role}-jwt` }));
    toast.success(`Welcome back, ${safeUser.name}`);
    router.push(ROLE_META[safeUser.role].homeRoute);
  };

  return (
    <div className="min-h-screen splash-pattern flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        <div className="ft-card rounded-md p-7 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="h-16 w-16 rounded-md bg-gradient-to-br from-[#E6F3E8] to-[#D4EBD8] flex items-center justify-center shadow-xs">
              <BrandLogo size={46} cutoutColor="#DEF0E0" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-[#14221A]">Sign in to FieldTrack</h1>
            <p className="mt-1 text-sm text-[#52675C]">
              Select a demo account or enter your credentials
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2.5">
            {[
              { role: "employee", label: "Employee", icon: Smartphone },
              { role: "manager", label: "Manager", icon: Users },
              { role: "admin", label: "Admin", icon: ShieldCheck },
            ].map((item) => {
              const Icon = item.icon;
              const acc = DEMO_ACCOUNTS.find((a) => a.role === item.role);
              const active = selectedRole === item.role;
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => handleSelectQuickAccount(acc)}
                  className={`flex flex-col items-center gap-1.5 rounded-md py-3 px-2 border text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? "ft-btn-gradient text-white border-transparent"
                      : "bg-[#F3F8F4] text-[#324A3D] border-[#1B5139]/12 hover:bg-[#E7F3E9]"
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="email">Work Email</Label>
              <div className="relative">
                <Mail className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full mt-2">
              Sign in as {ROLE_META[selectedRole]?.label}
              <ArrowRight className="h-4.5 w-4.5" />
            </Button>
          </form>
        </div>

        <InstallPwaBanner compact />
      </div>
    </div>
  );
}
