import type { NextConfig } from "next";
import path from "path";

const API_PROXY = process.env.API_PROXY_TARGET || "http://127.0.0.1:8000";

function neonStorageHost(): string | null {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  if (!endpoint) return null;
  try {
    return new URL(endpoint).hostname;
  } catch {
    return null;
  }
}

const neonHost = neonStorageHost();

const nextConfig: NextConfig = {
  // Monorepo: root has Neon package-lock; keep tracing inside web/
  outputFileTracingRoot: path.join(__dirname),
  skipTrailingSlashRedirect: true,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    qualities: [65, 70, 75],
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [96, 128, 256, 384],
    remotePatterns: [
      { protocol: "http", hostname: "127.0.0.1", pathname: "/media/**" },
      { protocol: "http", hostname: "localhost", pathname: "/media/**" },
      { protocol: "https", hostname: "**.onrender.com", pathname: "/media/**" },
      { protocol: "https", hostname: "**.vercel.app", pathname: "/media/**" },
      // Neon Object Storage (branch-scoped hosts like *.storage.*.aws.neon.tech)
      { protocol: "https", hostname: "**.aws.neon.tech", pathname: "/**" },
      { protocol: "https", hostname: "**.neon.tech", pathname: "/**" },
      ...(neonHost
        ? [{ protocol: "https" as const, hostname: neonHost, pathname: "/**" }]
        : []),
    ],
  },
  async headers() {
    // No script-src CSP yet: Next inlines bootstrap scripts, so a strict one needs per-request nonces.
    // These cover framing, MIME sniffing, referrer leaks and injected <base>/<form> targets.
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      {
        key: "Content-Security-Policy",
        value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
      },
      ...(process.env.NODE_ENV === "production"
        ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
        : []),
    ];
    return [{ source: "/:path*", headers: security }];
  },
  async rewrites() {
    // Force trailing slash on the upstream URL. Vercel often strips it before
    // proxying; Django APPEND_SLASH then 301s back to Vercel → redirect loop.
    return [
      {
        source: "/api/v1/:path*/",
        destination: `${API_PROXY}/api/v1/:path*/`,
      },
      {
        source: "/api/v1/:path*",
        destination: `${API_PROXY}/api/v1/:path*/`,
      },
      { source: "/media/:path*", destination: `${API_PROXY}/media/:path*` },
    ];
  },
};

export default nextConfig;
