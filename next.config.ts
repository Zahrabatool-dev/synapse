import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // SAMEORIGIN (not DENY) keeps any same-site framing working while
  // stopping other sites from embedding Synapse in an iframe.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Permissions-Policy",
    // Microphone stays available to this origin only, for voice notes.
    value: "camera=(), geolocation=(), payment=(), microphone=(self)",
  },
];

const nextConfig: NextConfig = {
  // Re-enabled: StrictMode double-invoking effects in development is
  // standard React behaviour and surfaces race bugs early. It has no
  // effect on production builds. Worth a quick live check of the note
  // editor after deploy, since that is the most effect-heavy screen.
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
