import type { MetadataRoute } from "next";
import { SHOP } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SHOP.name} · Reservas`,
    short_name: SHOP.name,
    description: SHOP.tagline,
    start_url: "/",
    display: "standalone",
    background_color: "#04060d",
    theme_color: "#04060d",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
