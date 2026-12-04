# Raquel Rodríguez — web

Landing de una sola página en Next.js (App Router, TypeScript), sin Tailwind ni librerías de UI.

## Arrancar en local

```bash
npm install
npm run dev
```

Abre http://localhost:3000. Para probar la versión de producción: `npm run build` y `npm run start`.

## Estructura

- `app/layout.tsx`: idioma, metadatos, viewport y tipografías (Stack Sans Headline y Google Sans Flex, desde Google Fonts).
- `app/globals.css`: todos los estilos.
- `app/page.tsx`: compone los bloques.
- `components/`: `Nav`, `Hero`, `Experiencia`, `Ventajas`, `Contacto`, `Pie` e `Interacciones` (única pieza de cliente: aparición, vídeos, menú, cinta, cifras y formulario).
- `public/assets/`: imágenes y vídeos.

El formulario es un borrador: todavía no envía. Falta conectar el WhatsApp o el correo de Raquel.

## Desplegar en Vercel

1. Sube esta carpeta a un repositorio de GitHub.
2. En vercel.com, **Add New → Project**, elige el repositorio y pulsa **Deploy** (Vercel detecta Next.js; no hay variables de entorno).

O desde la terminal: `npx vercel` para una vista previa y `npx vercel --prod` para producción.
