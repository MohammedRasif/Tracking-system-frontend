"use client";

import React, { useState } from "react";
import { Download, Share, PlusSquare, Smartphone, X, CheckCircle2 } from "lucide-react";
import { usePwa } from "./PwaProvider";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function InstallPwaBanner({ compact = false }) {
  const { isInstalled, isIOS, promptInstall, showIOSGuide, setShowIOSGuide } = usePwa();
  const [dismissed, setDismissed] = useState(false);

  if (isInstalled || dismissed) {
    return showIOSGuide ? (
      <InstallGuideModal isIOS={isIOS} onClose={() => setShowIOSGuide(false)} />
    ) : null;
  }

  return (
    <>
      <div
        className={`rounded-md border border-[#1B5139]/18 bg-gradient-to-r from-[#E4F3E7] to-[#EFF8F1] ${
          compact ? "p-3.5" : "p-4"
        } flex items-center justify-between gap-3`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-md bg-white border border-[#1B5139]/12 flex items-center justify-center shrink-0">
            <BrandLogo size={28} cutoutColor="#FFFFFF" />
          </div>
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-[#14221A] truncate">
              Install FieldTrack on Phone
            </p>
            <p className="text-sm text-[#52675C] truncate">
              Use from Home Screen — no App Store needed
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={promptInstall}
            className="inline-flex items-center gap-1.5 rounded-md ft-btn-gradient text-white text-sm font-semibold px-3.5 py-2 transition-all cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Install
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss install banner"
            className="p-1.5 rounded-md text-[#5E7066] hover:bg-white/70 transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {showIOSGuide && (
        <InstallGuideModal isIOS={isIOS} onClose={() => setShowIOSGuide(false)} />
      )}
    </>
  );
}

export function InstallGuideModal({ isIOS, onClose }) {
  return (
    <div className="fixed inset-0 z-[90] bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-md rounded-md bg-white p-6 shadow-xl border border-[#1B5139]/12">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-md bg-[#EBF2EC] flex items-center justify-center">
              <BrandLogo size={32} cutoutColor="#EBF2EC" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#16231C]">
                Install FieldTrack Web App
              </h3>
              <p className="text-xs text-[#5E7066]">
                Works like an app without Play Store or App Store
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[#F4F7F4] text-[#5E7066] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5 text-sm text-[#16231C]">
          {isIOS ? (
            <>
              <div className="flex items-start gap-3 p-3 rounded-md bg-[#F4F7F4]">
                <Share className="h-5 w-5 text-[#1B5139] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">1. Tap Share in Safari</p>
                  <p className="text-xs text-[#5E7066]">
                    Tap the Share icon at the bottom of your iPhone Safari browser.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-md bg-[#F4F7F4]">
                <PlusSquare className="h-5 w-5 text-[#1B5139] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">2. Choose &ldquo;Add to Home Screen&rdquo;</p>
                  <p className="text-xs text-[#5E7066]">
                    Scroll down, tap Add to Home Screen, then tap Add in the top corner.
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3 p-3 rounded-md bg-[#F4F7F4]">
                <Smartphone className="h-5 w-5 text-[#1B5139] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Android (Chrome / Edge)</p>
                  <p className="text-xs text-[#5E7066]">
                    Open browser menu (⋮) and tap <strong>Install app</strong> or{" "}
                    <strong>Add to Home screen</strong>.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-md bg-[#F4F7F4]">
                <Share className="h-5 w-5 text-[#1B5139] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-sm">iPhone / iPad (Safari)</p>
                  <p className="text-xs text-[#5E7066]">
                    Tap the Safari <strong>Share</strong> icon and select{" "}
                    <strong>Add to Home Screen</strong>.
                  </p>
                </div>
              </div>
            </>
          )}

          <div className="flex items-start gap-2.5 p-3 rounded-md bg-[#EBF2EC] text-xs text-[#1B5139]">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Once installed, employees open FieldTrack directly from their phone home screen in
              full-screen mode.
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-md bg-[#1B5139] hover:bg-[#143F2C] text-white py-2.5 text-sm font-medium transition-colors cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
