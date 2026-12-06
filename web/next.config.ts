import type { NextConfig } from "next";

const API_PROXY = process.env.API_PROXY_TARGET || "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  skipTrailingSlashRedirect: true,
  images: {
    // Port omitted = any port: images may come back via :8000 (server fetch) or the :3000/:3005 proxy.
    remotePatterns: [
      { protocol: "http", hostname: "127.0.0.1", pathname: "/media/**" },
      { protocol: "http", hostname: "localhost", pathname: "/media/**" },
      { protocol: "https", hostname: "**.onrender.com", pathname: "/media/**" },
      { protocol: "https", hostname: "**.vercel.app", pathname: "/media/**" },
    ],
  },
  async rewrites() {
    return [
      { source: "/api/v1/:path*", destination: `${API_PROXY}/api/v1/:path*` },
      { source: "/media/:path*", destination: `${API_PROXY}/media/:path*` },
    ];
  },
};

export default nextConfig;
