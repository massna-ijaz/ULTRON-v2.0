const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** Public address of the site, used for canonical links, sitemap and previews. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");

export const SITE_TITLE = "ULTRON v2.0 | 3D Holographic AI Voice Assistant";
export const SITE_DESCRIPTION =
  "Open-source 3D holographic AI assistant for the browser. Talk to it, spin it with hand gestures and control an Android phone. Built with Next.js, Three.js and MediaPipe.";
export const REPO_URL = "https://github.com/massna-ijaz/ULTRON-v2.0";
