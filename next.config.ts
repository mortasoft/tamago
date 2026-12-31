import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // El indicador flotante de desarrollo tapaba la barra de cuidados.
  devIndicators: false,
  serverExternalPackages: ["mysql2", "web-push"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
