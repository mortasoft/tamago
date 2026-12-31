import type { Metadata, Viewport } from "next";
import { Nunito, Silkscreen } from "next/font/google";
import { SPECIES_CATALOG } from "@/lib/game/species";
import "./globals.css";

const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-pixel",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tamago — Tu Mascota Virtual Pixel Art",
  description:
    `Cuida, alimenta, juega y evoluciona tu mascota virtual pixel art desde el huevo hasta ${SPECIES_CATALOG.length} criaturas únicas.`,
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Tamago",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#ff85b3",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`${silkscreen.variable} ${nunito.variable}`}>
      <body className="font-sans antialiased min-h-dvh overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
