"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";

const PwaContext = createContext({
  canInstall: false,
  isInstalled: false,
  isIOS: false,
  promptInstall: async () => false,
  showIOSGuide: false,
  setShowIOSGuide: () => {},
});

const emptySubscribe = () => () => {};

function subscribeStandalone(callback) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener?.("change", callback);
  return () => mq.removeEventListener?.("change", callback);
}

export function PwaProvider({ children }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installedViaEvent, setInstalledViaEvent] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const isIOS = useSyncExternalStore(
    emptySubscribe,
    () => /iPad|iPhone|iPod/.test(window.navigator.userAgent || "") && !window.MSStream,
    () => false
  );

  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true,
    () => false
  );

  const isInstalled = isStandalone || installedViaEvent;

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Register Service Worker for installable PWA + offline caching
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => {});
    }

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setInstalledViaEvent(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const promptInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (outcome === "accepted") {
        setInstalledViaEvent(true);
        return true;
      }
      return false;
    }
    setShowIOSGuide(true);
    return false;
  };

  return (
    <PwaContext.Provider
      value={{
        canInstall: Boolean(deferredPrompt) || (!isInstalled && isIOS),
        isInstalled,
        isIOS,
        promptInstall,
        showIOSGuide,
        setShowIOSGuide,
      }}
    >
      {children}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  return useContext(PwaContext);
}
