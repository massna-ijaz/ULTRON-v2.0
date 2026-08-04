import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ULTRON v2.0 // Holographic AI Interface",
  description: "Next-gen 3D Holographic AI Assistant with real-time hand gesture tracking, ADB mobile integration, and voice interaction built by Massna Ijaz.",
  keywords: ["ULTRON", "Three.js", "Holographic UI", "AI Assistant", "MediaPipe", "Next.js"],
  authors: [{ name: "Massna Ijaz" }],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#000a14",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
