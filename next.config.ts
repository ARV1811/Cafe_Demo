import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "10.155.188.16",
    "10.155.188.*",
    "10.29.207.137",
    "10.29.207.*",
    "10.*.*.*",
    "192.168.*.*",
    "172.*.*.*",
  ],
  images: {
    unoptimized: false,
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
