import type { Metadata, Viewport } from "next";
import { M_PLUS_Rounded_1c, Mochiy_Pop_One } from "next/font/google";
import { SPECIES_CATALOG } from "@/lib/game/species";
import "./globals.css";

const display = Mochiy_Pop_One({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-title",
  display: "swap",
  preload: false,
});

const text = M_PLUS_Rounded_1c({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-text",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Tamago — Tu mascota virtual en 3D",
  description:
    `Cuida, alimenta, juega y evoluciona tu mascota virtual en 3D desde el huevo hasta ${SPECIES_CATALOG.length} criaturas únicas.`,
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
  themeColor: "#6cc3ff",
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
    <html lang="es" className={`${display.variable} ${text.variable}`}>
      <body className="font-sans antialiased min-h-dvh overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
