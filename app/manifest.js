export default function manifest() {
  return {
    name: "FieldTrack — Employee Tracking & Attendance",
    short_name: "FieldTrack",
    description:
      "Employee GPS tracking, effortless attendance, field visits, and daily work reports.",
    start_url: "/employee",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#EBF2EC",
    theme_color: "#1B5139",
    categories: ["business", "productivity"],
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
