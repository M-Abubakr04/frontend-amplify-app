import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "e1-api.qa.trainermetrics.com",
      },
      {
        protocol: "https",
        hostname: "*.trainermetrics.com",
      },
      {
        protocol: "http",
        hostname: "*.trainermetrics.com",
      },
      {
        protocol: "https",
        hostname: "**.trainermetrics.com",
      },
    ],
  },
};

export default nextConfig;
