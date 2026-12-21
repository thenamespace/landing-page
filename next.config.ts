import { withPostHogConfig } from "@posthog/nextjs-config";
import type { NextConfig } from "next";

/** PostHog EU project "Namespace". A project id is not a secret. */
const POSTHOG_PROJECT_ID = "326435";

// Production builds on Vercel, which sets VERCEL_GIT_COMMIT_SHA. The Docker image build passes
// GIT_SHA and the key as a BuildKit secret (Dockerfile).
// Without the key (local and preview builds), no sourcemaps are generated or uploaded.
const appVersion = process.env.GIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "dev";
const sourcemapsApiKey = process.env.POSTHOG_SOURCEMAPS_API_KEY;

const config: NextConfig = {
  // Inlined at build time: the PostHog release (app_version) on browser and server events.
  env: { APP_VERSION: appVersion },
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [],
  },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/blog.html", destination: "/blog", permanent: true },
      { source: "/blog/:slug.html", destination: "/blog/:slug", permanent: true },
      // Legacy Webflow blog paths are still indexed and cited by AI search.
      { source: "/blogs", destination: "/blog", permanent: true },
      { source: "/blogs/new-year-new-updates", destination: "/blog", permanent: true },
      { source: "/blogs/:slug", destination: "/blog/:slug", permanent: true },
    ];
  },
  async headers() {
    const headers = [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/assets/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
    if (process.env.NOINDEX) {
      headers.push({
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      });
    }
    return headers;
  },
};

// Injects chunk ids and the release, uploads the maps, then deletes them so they never ship.
// Must stay the outermost wrapper.
export default withPostHogConfig(config, {
  host: "https://eu.posthog.com",
  personalApiKey: sourcemapsApiKey,
  projectId: POSTHOG_PROJECT_ID,
  sourcemaps: {
    enabled: Boolean(sourcemapsApiKey),
    releaseName: "landing-page",
    releaseVersion: appVersion,
  },
});
