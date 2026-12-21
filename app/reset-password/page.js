"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Lock, Eye, EyeOff, CheckCircle2, ShieldAlert, Loader2, ArrowRight } from "lucide-react";
import { clearPasswordReset } from "@/store/slices/authSlice";
import { useResetPasswordMutation } from "@/store/api/baseApi";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function ResetPasswordPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { hydrated, passwordReset } = useSelector((state) => state.auth);
  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const isAuthorized = Boolean(
    passwordReset?.email && passwordReset?.otpVerified && passwordReset?.resetToken
  );

  useEffect(() => {
    if (hydrated && !isAuthorized) {
      router.replace("/forgot-password");
    }
  }, [hydrated, isAuthorized, router]);

  const rules = [
    { label: "At least 8 characters", ok: newPassword.length >= 8 },
    { label: "Uppercase & lowercase letters", ok: /[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword) },
    { label: "Contains at least 1 number", ok: /\d/.test(newPassword) },
    { label: "Passwords match", ok: Boolean(newPassword) && newPassword === confirmPassword },
  ];
  const allRulesPass = rules.every((r) => r.ok);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!allRulesPass) {
      toast.error("Please satisfy all password security requirements.");
      return;
    }

    try {
      const res = await resetPassword({
        email: passwordReset.email,
        resetToken: passwordReset.resetToken,
        newPassword,
        confirmPassword,
      }).unwrap();

      dispatch(clearPasswordReset());
      toast.success(res?.message || "Password updated! Please sign in.");
      router.replace("/login");
    } catch (err) {
      toast.error(err?.data?.message || "Could not update password. Please try again.");
    }
  };

  if (!hydrated || !isAuthorized) {
    return null;
  }

  return (
    <div className="min-h-screen splash-pattern flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md animate-enter-1">
        <div className="ft-stat-box rounded-md p-7 sm:p-8">
          <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-[#45B248]/14 blur-2xl" />

          <div className="relative z-10">
            <span className="inline-flex items-center rounded-md bg-[#E7F4EA] border border-[#1B5139]/15 px-2.5 py-1 text-xs font-bold text-[#1B5139]">
              Step 3 of 3 · Set New Password
            </span>

            <div className="mt-5 flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-md bg-gradient-to-br from-[#1B5139] to-[#2E8B3D] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Lock className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#14221A]">
                  New Password
                </h1>
                <p className="text-sm text-[#52675C]">
                  Updating account <strong className="text-[#14221A]">{passwordReset.email}</strong>
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <Label htmlFor="new-password">New Password</Label>
                <div className="relative">
                  <Lock className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
                  <Input
                    id="new-password"
                    type={showNew ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter a strong password"
                    className="pl-10 pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((p) => !p)}
                    className="absolute right-3 top-3 text-[#52675C] hover:text-[#1B5139] cursor-pointer"
                    aria-label={showNew ? "Hide new password" : "Show new password"}
                  >
                    {showNew ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <div>
                <Label htmlFor="confirm-password">Confirm Password</Label>
                <div className="relative">
                  <Lock className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
                  <Input
                    id="confirm-password"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="pl-10 pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((p) => !p)}
                    className="absolute right-3 top-3 text-[#52675C] hover:text-[#1B5139] cursor-pointer"
                    aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              {/* Password Strength Checklist */}
              <div className="rounded-md bg-[#F2F9F4] border border-[#1B5139]/12 p-3.5 space-y-1.5">
                {rules.map((r) => (
                  <p
                    key={r.label}
                    className={`text-xs font-semibold flex items-center gap-2 ${
                      r.ok ? "text-[#1B5139]" : "text-[#6D8176]"
                    }`}
                  >
                    {r.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-[#2E8B3D] shrink-0" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-[#96A99E] shrink-0" />
                    )}
                    {r.label}
                  </p>
                ))}
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={isLoading || !allRulesPass}
                className="w-full font-heading"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    Updating Password...
                  </>
                ) : (
                  <>
                    Update Password &amp; Sign in
                    <ArrowRight className="h-4.5 w-4.5" />
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
