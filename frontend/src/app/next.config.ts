import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.blob.core.windows.net" },
      { protocol: "https", hostname: "*.azureedge.net"         },
      { protocol: "https", hostname: "cinegen-cdn.azureedge.net" },
    ],
  },
  env: {
    NEXT_PUBLIC_API_URL:        process.env.NEXT_PUBLIC_API_URL        ?? "http://localhost:5000/api",
    NEXT_PUBLIC_STRIPE_PK:      process.env.NEXT_PUBLIC_STRIPE_PK      ?? "",
    NEXT_PUBLIC_RAZORPAY_KEY_ID: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "",
  },
};

export default nextConfig;
