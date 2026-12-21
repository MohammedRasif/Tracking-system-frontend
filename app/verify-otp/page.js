"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { ShieldCheck, ArrowRight, RotateCcw, ArrowLeft, Loader2 } from "lucide-react";
import { setResetOtpVerified } from "@/store/slices/authSlice";
import { useForgotPasswordMutation, useVerifyOtpMutation } from "@/store/api/baseApi";
import { Button } from "@/components/ui/button";

const OTP_LENGTH = 6;

export default function VerifyOtpPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { hydrated, passwordReset } = useSelector((state) => state.auth);
  const storedEmail = passwordReset?.email || "";

  const [verifyOtp, { isLoading }] = useVerifyOtpMutation();
  const [resendOtp, { isLoading: isResending }] = useForgotPasswordMutation();

  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [cooldown, setCooldown] = useState(60);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (hydrated && !storedEmail) {
      router.replace("/forgot-password");
    }
  }, [hydrated, storedEmail, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleDigitChange = (idx, value) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[idx] = "";
      setDigits(next);
      return;
    }

    // Handle pasting full 6-digit OTP
    if (clean.length > 1) {
      const pasted = clean.slice(0, OTP_LENGTH).split("");
      const next = Array(OTP_LENGTH).fill("");
      pasted.forEach((ch, i) => {
        next[i] = ch;
      });
      setDigits(next);
      const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[idx] = clean[0];
    setDigits(next);
    if (idx < OTP_LENGTH - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    const otp = digits.join("");
    if (otp.length !== OTP_LENGTH) {
      toast.error("Please enter all 6 digits of the OTP code.");
      return;
    }

    try {
      // Sends BOTH stored email from Redux store + entered OTP
      const res = await verifyOtp({ email: storedEmail, otp }).unwrap();
      dispatch(setResetOtpVerified({ resetToken: res.resetToken }));
      toast.success("OTP verified! You can now set a new password.");
      router.push("/reset-password");
    } catch (err) {
      toast.error(err?.data?.message || "Invalid or expired OTP code.");
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || !storedEmail) return;
    try {
      const res = await resendOtp({ email: storedEmail }).unwrap();
      setCooldown(60);
      setDigits(Array(OTP_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
      toast.success("A new OTP has been sent to your email.");
      if (res?.demoOtp) {
        toast.info(`Demo Mode OTP: ${res.demoOtp}`, { duration: 7000 });
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to resend OTP.");
    }
  };

  if (!hydrated || !storedEmail) {
    return null;
  }

  return (
    <div className="min-h-screen splash-pattern flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md animate-enter-1">
        <div className="ft-stat-box rounded-md p-7 sm:p-8">
          <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-[#45B248]/14 blur-2xl" />

          <div className="relative z-10">
            <span className="inline-flex items-center rounded-md bg-[#E7F4EA] border border-[#1B5139]/15 px-2.5 py-1 text-xs font-bold text-[#1B5139]">
              Step 2 of 3 · Verify OTP
            </span>

            <div className="mt-5 flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-md bg-gradient-to-br from-[#1B5139] to-[#2E8B3D] text-white flex items-center justify-center shrink-0 shadow-sm">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#14221A]">
                  Enter OTP Code
                </h1>
                <p className="text-sm text-[#52675C]">
                  Sent to <strong className="text-[#14221A]">{storedEmail}</strong>
                </p>
              </div>
            </div>

            <form onSubmit={handleVerify} className="mt-6 space-y-5">
              <div className="grid grid-cols-6 gap-2.5">
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={idx === 0 ? "one-time-code" : "off"}
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    aria-label={`OTP digit ${idx + 1}`}
                    className="font-heading h-13 w-full rounded-md border-2 border-[#1B5139]/20 bg-white text-center text-xl font-extrabold text-[#14221A] shadow-xs focus:border-[#1B5139] focus:ring-2 focus:ring-[#2E8B3D]/30 focus:outline-none transition-all"
                  />
                ))}
              </div>

              <Button type="submit" size="lg" disabled={isLoading} className="w-full font-heading">
                {isLoading ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    Verifying OTP...
                  </>
                ) : (
                  <>
                    Verify OTP
                    <ArrowRight className="h-4.5 w-4.5" />
                  </>
                )}
              </Button>
            </form>

            <div className="mt-5 flex items-center justify-between text-sm">
              <Link
                href="/forgot-password"
                className="inline-flex items-center gap-1 font-semibold text-[#52675C] hover:text-[#1B5139]"
              >
                <ArrowLeft className="h-4 w-4" />
                Change email
              </Link>

              <button
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0 || isResending}
                className="inline-flex items-center gap-1.5 font-semibold text-[#1B5139] disabled:text-[#7A8F83] disabled:cursor-not-allowed hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
