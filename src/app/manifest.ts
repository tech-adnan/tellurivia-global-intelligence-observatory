import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand.fullName,
    short_name: brand.name,
    description: brand.shortDescription,
    id: "/",
    start_url: "/",
    display: "standalone",
    background_color: "#070B12",
    theme_color: "#070B12",
    icons: [
      { src: brand.assets.icon192, sizes: "192x192", type: "image/png" },
      { src: brand.assets.icon512, sizes: "512x512", type: "image/png" },
    ],
  };
}
