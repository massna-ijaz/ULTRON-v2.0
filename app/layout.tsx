import type { Metadata, Viewport } from "next";
import { REPO_URL, SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: "ULTRON v2.0",
  keywords: [
    "AI voice assistant",
    "holographic UI",
    "hand gesture control",
    "Three.js",
    "Next.js",
    "MediaPipe",
    "Groq",
    "Android ADB",
  ],
  authors: [{ name: "Massna Ijaz", url: "https://github.com/massna-ijaz" }],
  creator: "Massna Ijaz",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "ULTRON v2.0",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#000a14",
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "ULTRON v2.0",
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "MultimediaApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires WebGL 2. Voice input needs Chrome, Edge or Safari.",
  featureList: [
    "3D holographic orb rendered with Three.js",
    "Hand gesture control through the webcam",
    "Voice conversation with a Groq language model",
    "Android phone control through ADB",
  ],
  sameAs: REPO_URL,
  author: {
    "@type": "Person",
    name: "Massna Ijaz",
    url: "https://github.com/massna-ijaz",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        {children}
      </body>
    </html>
  );
}
