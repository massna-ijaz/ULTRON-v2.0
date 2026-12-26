import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    // About 19 MB of hand tracking files that only change with a MediaPipe upgrade
    return ["/wasm/:path*", "/models/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
    }));
  },
};

export default nextConfig;
