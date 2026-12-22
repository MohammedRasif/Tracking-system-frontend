"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import {
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { loginSuccess } from "@/store/slices/authSlice";
import { useLoginMutation } from "@/store/api/baseApi";
import { ROLE_META } from "@/lib/rbac";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { InstallPwaBanner } from "@/components/pwa/InstallPwaBanner";

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { hydrated, isAuthenticated, user: currentUser } = useSelector((state) => state.auth);
  const [loginApi, { isLoading }] = useLoginMutation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const apiConfigured = Boolean(process.env.NEXT_PUBLIC_API_BASE_URL);

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return;
    const role = String(currentUser?.role || "").trim().toLowerCase();
    if (ROLE_META[role]?.homeRoute) {
      router.replace(ROLE_META[role].homeRoute);
    }
  }, [hydrated, isAuthenticated, currentUser, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await loginApi({ email: email.trim().toLowerCase(), password }).unwrap();
      const rawUser = res.user || res.data?.user;
      const token = res.accessToken || res.token || res.data?.accessToken;
      const refreshToken = res.refreshToken || res.data?.refreshToken || null;

      if (!rawUser || !token) {
        toast.error("Invalid authentication response from server.");
        return;
      }

      const normalizedRole = String(rawUser.role || "").trim().toLowerCase();
      const roleConfig = ROLE_META[normalizedRole];
      if (!roleConfig) {
        toast.error("Your account role is not authorized for this app.");
        return;
      }

      const user = { ...rawUser, role: normalizedRole };
      dispatch(loginSuccess({ user, token, refreshToken }));
      toast.success(`Welcome back, ${user.name}`);
      router.replace(roleConfig.homeRoute);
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

          {!apiConfigured && (
            <div className="relative z-10 mt-5 rounded-md bg-amber-50 border border-amber-200 p-3.5 text-xs font-medium text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                <strong>Backend API not configured:</strong> Set{" "}
                <code>NEXT_PUBLIC_API_BASE_URL</code> and <code>NEXT_PUBLIC_SOCKET_URL</code> in
                Vercel Environment Variables to connect your Express.js server.
              </span>
            </div>
          )}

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
                  placeholder="Enter your password"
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
