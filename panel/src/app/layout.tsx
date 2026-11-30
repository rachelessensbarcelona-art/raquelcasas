import type { Metadata, Viewport } from "next";
import { Google_Sans_Flex, Stack_Sans_Headline } from "next/font/google";
import "./globals.css";

const texto = Google_Sans_Flex({ variable: "--font-texto", subsets: ["latin"], display: "swap" });
const titular = Stack_Sans_Headline({ variable: "--font-titular-web", subsets: ["latin"], weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  title: "Panel de Raquel",
  description: "Empresas, CRM y facturación de Raquel Rodríguez",
  appleWebApp: { capable: true, title: "Panel Raquel", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#f7f7f7" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${texto.variable} ${titular.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
