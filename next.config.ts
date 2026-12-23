import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  images: {
    // screenshots are full of small text, which goes soft at the default 75
    qualities: [75, 90],
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 828, 1200, 1600, 2400, 3600],
  },
};
export default config;
