import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // A cota gratuita de Image Optimization da Vercel estourou (HTTP 402 em /_next/image).
    // As fotos já saem otimizadas pela URL do Cloudinary (lib/utils.ts).
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;