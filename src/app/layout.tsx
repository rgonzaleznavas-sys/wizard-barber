import type { Metadata, Viewport } from "next";
import { Cinzel, Inter } from "next/font/google";
import "./globals.css";
import { SHOP } from "@/lib/config";
import { MagicDust, SparkOnTap } from "@/components/Magic";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["500", "700"] });

export const metadata: Metadata = {
  title: `${SHOP.name} · Reserva tu cita`,
  description: `${SHOP.tagline}. Agenda tu corte en segundos.`,
  appleWebApp: { capable: true, title: SHOP.name, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#04060d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${inter.variable} ${cinzel.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <div className="mist" aria-hidden />
        <MagicDust />
        <SparkOnTap />
        <div className="relative z-10 flex min-h-full flex-1 flex-col">{children}</div>
      </body>
    </html>
  );
}
