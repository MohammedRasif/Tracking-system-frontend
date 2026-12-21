"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import {
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  Users,
  Smartphone,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { loginSuccess } from "@/store/slices/authSlice";
import { useLoginMutation } from "@/store/api/baseApi";
import { DEMO_ACCOUNTS } from "@/lib/mockData";
import { ROLE_META } from "@/lib/rbac";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { InstallPwaBanner } from "@/components/pwa/InstallPwaBanner";

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [loginApi, { isLoading }] = useLoginMutation();

  const [email, setEmail] = useState("rose@fieldtrack.io");
  const [password, setPassword] = useState("password123");
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState("employee");

  const handleSelectQuickAccount = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setSelectedRole(acc.role);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await loginApi({ email: email.trim(), password }).unwrap();
      const user = res.user;
      const token = res.accessToken || res.token;
      const refreshToken = res.refreshToken || null;
      dispatch(loginSuccess({ user, token, refreshToken }));
      toast.success(`Welcome back, ${user.name}`);
      router.push(ROLE_META[user.role]?.homeRoute || "/employee");
    } catch (err) {
      toast.error(err?.data?.message || "Invalid email or password");
    }
  };

  return (
    <div className="min-h-screen splash-pattern flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-5 animate-enter-1">
        <div className="ft-stat-box rounded-md p-7 sm:p-8">
          <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-[#45B248]/14 blur-2xl" />

          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="h-16 w-16 rounded-md bg-gradient-to-br from-[#E4F4E7] to-[#CFEAD4] border border-[#1B5139]/15 flex items-center justify-center shadow-sm">
              <BrandLogo size={46} cutoutColor="#DBF0DF" />
            </div>
            <h1 className="font-heading mt-4 text-3xl font-bold tracking-tight text-[#14221A]">
              Sign in to FieldTrack
            </h1>
            <p className="mt-1.5 text-sm font-medium text-[#52675C]">
              Sign in with your company-assigned email &amp; password
            </p>
          </div>

          {/* Demo Account Quick-Fill Pills (for frontend preview) */}
          <div className="relative z-10 mt-6 grid grid-cols-3 gap-2.5">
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
                  className={`flex flex-col items-center gap-1.5 rounded-md py-3.5 px-2 border text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? "ft-btn-gradient text-white border-transparent scale-[1.02]"
                      : "bg-gradient-to-b from-white to-[#F2F9F4] text-[#2E4639] border-[#1B5139]/15 hover:border-[#2E8B3D]/40"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="font-heading">{item.label}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="relative z-10 mt-6 space-y-4">
            <div>
              <Label htmlFor="email">Work Email</Label>
              <div className="relative">
                <Mail className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  placeholder="name@company.com"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label htmlFor="password" className="mb-0">
                  Password
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-sm font-semibold text-[#1B5139] hover:text-[#2E8B3D] hover:underline transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-3 text-[#52675C] hover:text-[#1B5139] cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <Button type="submit" size="lg" disabled={isLoading} className="w-full mt-2 font-heading">
              {isLoading ? (
                <>
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight className="h-4.5 w-4.5" />
                </>
              )}
            </Button>
          </form>

          <p className="relative z-10 mt-5 pt-4 border-t border-[#1B5139]/10 text-center text-xs font-medium text-[#52675C]">
            Accounts are pre-registered by your Admin. Need access? Contact your administrator.
          </p>
        </div>

        <InstallPwaBanner compact />
      </div>
    </div>
  );
}
