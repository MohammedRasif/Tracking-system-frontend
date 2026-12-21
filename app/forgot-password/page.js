"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import { Mail, ArrowLeft, ArrowRight, KeyRound, Loader2 } from "lucide-react";
import { setResetEmail } from "@/store/slices/authSlice";
import { useForgotPasswordMutation } from "@/store/api/baseApi";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const [email, setEmail] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned) return;

    try {
      const res = await forgotPassword({ email: cleaned }).unwrap();
      // Store user email in Redux store so it is automatically sent together with OTP on verify
      dispatch(setResetEmail(cleaned));
      toast.success(res?.message || "Verification OTP sent to your email.");
      if (res?.demoOtp) {
        toast.info(`Demo Mode OTP: ${res.demoOtp}`, { duration: 7000 });
      }
      router.push("/verify-otp");
    } catch (err) {
      toast.error(err?.data?.message || "Unable to send OTP. Please check your email.");
    }
  };

  return (
    <div className="min-h-screen splash-pattern flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md animate-enter-1">
        <div className="ft-stat-box rounded-md p-7 sm:p-8">
          <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-[#45B248]/14 blur-2xl" />

          <div className="relative z-10">
            <span className="inline-flex items-center rounded-md bg-[#E7F4EA] border border-[#1B5139]/15 px-2.5 py-1 text-xs font-bold text-[#1B5139]">
              Step 1 of 3 · Email Verification
            </span>

            <div className="mt-5 flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-md bg-gradient-to-br from-[#1B5139] to-[#2E8B3D] text-white flex items-center justify-center shrink-0 shadow-sm">
                <KeyRound className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#14221A]">
                  Forgot Password
                </h1>
                <p className="text-sm text-[#52675C]">
                  Enter your registered work email to receive a 6-digit OTP.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <Label htmlFor="reset-email">Registered Work Email</Label>
                <div className="relative">
                  <Mail className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
                  <Input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rose@fieldtrack.io"
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <Button type="submit" size="lg" disabled={isLoading} className="w-full font-heading">
                {isLoading ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    Send OTP Code
                    <ArrowRight className="h-4.5 w-4.5" />
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 pt-4 border-t border-[#1B5139]/10 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B5139] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
