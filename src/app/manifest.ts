import type { MetadataRoute } from "next";

/* eslint-disable no-restricted-syntax -- el manifest no admite var(): duplica --bg y --accent del tema oscuro (globals.css) */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fortachones Power",
    short_name: "Fortachones",
    description: "Registro de rutinas y entrenamientos de gimnasio, con cronómetro de descanso.",
    lang: "es",
    start_url: "/hoy",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0d0d0d",
    theme_color: "#0d0d0d",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
/* eslint-enable no-restricted-syntax */
