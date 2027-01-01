import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@resvg/resvg-js"],
  // ogg-opus-decoder (lib/speech.ts: oggToWav) faqat brauzerda ishlaydi, lekin build uning Node qismini ham yig‘ishga urinib to‘xtaydi.
  turbopack: { resolveAlias: { "@eshaz/web-worker": "@eshaz/web-worker/cjs/browser.js" } },
  outputFileTracingIncludes: { "/api/certificates/*": ["./assets/fonts/*.ttf"] },
  async headers() {
    return [{ source: "/voice/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
};

export default nextConfig;
