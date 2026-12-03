import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Imagens de produto vêm de domínios externos; usamos <img> simples no MVP.
    unoptimized: true,
  },
};

export default nextConfig;
