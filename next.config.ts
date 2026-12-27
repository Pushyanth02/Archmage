import { existsSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";

/* R-08/R-09 (v2.0): TWO independent build modes — they never contaminate
   each other.

   DEFAULT (Vercel / self-host / `bun run build`): a normal Next.js
   production build with standalone packaging, exactly as before.

   BUILD_MODE=pages (GitHub Pages / `bun run build:pages`): a static export
   (output:"export") with images.unoptimized and a repository-subpath
   basePath/assetPrefix driven by BASE_PATH. The path is normalized
   (leading slash, no trailing slash, "/" → root). NEXT_PUBLIC_BASE_PATH is
   mirrored here so the runtime assetPath() helper (which prefixes
   hand-written public-asset URLs Next's basePath does NOT rewrite) sees
   the same value even when the caller only sets BASE_PATH. */

const PAGES_MODE = process.env.BUILD_MODE === "pages";

function normalizeBasePath(raw: string | undefined): string {
  if (!raw || raw === "/") return "";
  const withSlash = raw.startsWith("/") ? raw : `/${raw}`;
  return withSlash.replace(/\/+$/, "");
}

const BASE_PATH = normalizeBasePath(process.env.BASE_PATH);

if (PAGES_MODE && BASE_PATH && !process.env.NEXT_PUBLIC_BASE_PATH) {
  // Set BEFORE webpack starts bundling, so NEXT_PUBLIC_ inlining picks it up.
  process.env.NEXT_PUBLIC_BASE_PATH = BASE_PATH;
}

const nextConfig: NextConfig = {
  /* v3.4.1 security hardening (audit S-2): stop advertising the framework
     version in every response header. */
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_ZERIE: existsSync(".zerie.local.json") ? readFileSync(".zerie.local.json", "utf8") : "{}",
    NEXT_PUBLIC_OFFLINE: PAGES_MODE && process.env.OFFLINE_PLAY !== "off" ? "on" : "off" },
  ...(PAGES_MODE
    ? {
        output: "export" as const,
        basePath: BASE_PATH || undefined,
        assetPrefix: BASE_PATH || undefined,
        images: { unoptimized: true },
        /* V1.2-upstream mechanism: the static export has no server — exclude
           any .ts route handlers under src/app from the Pages build (pages/
           layouts are .tsx and stay included). The game is zero-backend by
           design, so this is a guard, not a feature. */
        pageExtensions: ["tsx", "jsx"] as const,
      }
    : {
        output: "standalone" as const,
        /* v3.4.1 loading fix (audit L-1): the game ships ~180 static asset
           files (sprites, sheets, manifests, fonts) that Next serves with
           Cache-Control: max-age=0 — every visit revalidates each one
           conditionally. They are content-stable between releases (the
           deploy directory is versioned as a whole), so serve them with a
           long max-age + ETag: a returning browser gets 304s for a day,
           and release cadence (weeks) makes one-day staleness a non-issue.
           HTML/documents must NOT be cached this way, and the /_next/static
           pipeline already sends immutable — this only covers public/. */
        async headers() {
          return [
            {
              source: "/assets/:path*",
              headers: [
                { key: "Cache-Control", value: "public, max-age=86400" },
              ],
            },
            {
              source: "/particles/:path*",
              headers: [
                { key: "Cache-Control", value: "public, max-age=86400" },
              ],
            },
          ];
        },
      }),
  /* Recovery Phase 4: TypeScript build errors are FATAL — the project
     type-checks clean (bunx tsc --noEmit = 0 errors), so the old
     ignoreBuildErrors:true suppression is removed. */
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: false,
};

export default nextConfig;
