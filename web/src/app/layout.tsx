import type { Metadata, Viewport } from "next";
import { AuthProvider } from "@/lib/auth";
import { CARE_EMAIL, SITE_URL } from "@/lib/site";
import "./globals.css";

const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN ||
  process.env.API_PROXY_TARGET ||
  "https://wansi-api.onrender.com";

const FONT_CSS =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Jost:wght@300;400;500;600&display=swap";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Wansi | Women's Clothing Online in Pakistan",
    template: "%s | Wansi",
  },
  description:
    "Shop ready to wear and unstitched women clothing at wansi.pk. Cash on delivery across Pakistan. Care: care@wansi.pk.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: "/icon.svg",
  },
  openGraph: {
    siteName: "Wansi",
    url: SITE_URL,
    type: "website",
  },
  other: {
    "contact:email": CARE_EMAIL,
  },
};

export const viewport: Viewport = {
  themeColor: "#4A1942",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href={API_ORIGIN} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://storage.c-8.us-east-2.aws.neon.tech" />
        <link rel="preload" as="style" href={FONT_CSS} />
        {/* media=print + inline onload: non-blocking without Client Component onLoad props */}
        <link id="wansi-fonts" rel="stylesheet" href={FONT_CSS} media="print" suppressHydrationWarning />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var l=document.getElementById('wansi-fonts');if(l){l.onload=function(){l.media='all'};l.media='all'}})();`,
          }}
        />
        <noscript>
          <link rel="stylesheet" href={FONT_CSS} />
        </noscript>
      </head>
      <body className="min-h-dvh antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
