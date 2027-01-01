import type { NextConfig } from "next";

const cloud = process.env.CLOUDINARY_CLOUD_NAME;

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Screens that were moved or merged into others.
  async redirects() {
    return [
      { source: "/partner", destination: "/", permanent: false },
      { source: "/partner/join", destination: "/join", permanent: false },
      { source: "/admin/telegram", destination: "/admin/messages", permanent: false },
      { source: "/admin/telegram-dashboard", destination: "/admin/analytics", permanent: false },
      { source: "/admin/webhooks", destination: "/admin/leads?tab=webhooks", permanent: false },
      { source: "/admin/performance", destination: "/admin/partners", permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com", pathname: cloud ? `/${cloud}/**` : "/**" },
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
};

export default nextConfig;
