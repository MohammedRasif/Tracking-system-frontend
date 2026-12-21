import "./globals.css";
import { Toaster } from "sonner";
import { StoreProvider } from "@/store/StoreProvider";
import { PwaProvider } from "@/components/pwa/PwaProvider";
import { AppSplashGate } from "@/components/brand/AppSplashGate";

export const metadata = {
  title: "FieldTrack — Employee Tracking & Attendance System",
  description:
    "Modern employee GPS tracking, effortless attendance check-in, field visit logs, and SaaS operations dashboard.",
  applicationName: "FieldTrack",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FieldTrack",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport = {
  themeColor: "#1B5139",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#F1F7F2] text-[#14221A] selection:bg-[#1B5139] selection:text-white">
        <StoreProvider>
          <PwaProvider>
            <AppSplashGate>{children}</AppSplashGate>
            <Toaster
              position="top-center"
              richColors
              toastOptions={{
                style: {
                  borderRadius: "6px",
                  fontFamily: "var(--font-sans)",
                },
              }}
            />
          </PwaProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
