import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Raquel Rodríguez",
  description:
    "Raquel Rodríguez ayuda a constructores, promotores y reformistas a construir, equipar y vender viviendas sostenibles: una obra con menos papel, viviendas equipadas de forma sostenible y textiles sostenibles.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/* Stack Sans Headline y Google Sans Flex no están en el catálogo de next/font/google
   de esta versión de Next, así que se cargan con la misma hoja de Google Fonts que el origen. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* Como en el origen: la clase "js" se pone antes del primer pintado, para que
            los .revela no se vean un instante antes de ocultarse y animarse. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <link rel="preload" as="image" href="/assets/casa/promocion.jpg" fetchPriority="high" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Stack+Sans+Headline:wght@400;500&family=Google+Sans+Flex:wght@400;500;600&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
