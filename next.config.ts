import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["mysql2", "web-push"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
