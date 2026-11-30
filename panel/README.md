# Panel de Raquel

Dashboard para Raquel Rodríguez: emprendimientos, CRM, facturas y paquete trimestral para la gestora.

## Qué incluye

- **Inicio**: beneficio del trimestre, ingresos vs gastos (6 meses), IVA (303) e IRPF (130) estimados, últimas facturas, embudo del CRM, tareas y objetivos.
- **Negocios**: cada emprendimiento con su color, sus bases de datos, clientes por estado, tareas, objetivos (KPIs) mensuales y sus facturas.
- **CRM**: importa Excel (`.xlsx`), CSV o PDF de cualquier CRM. Las columnas se relacionan solas (nombre, apellidos, email, teléfono, empresa, estado, notas) y se pueden corregir; lo que no se relaciona se guarda como "datos adicionales". Omite duplicados por email/teléfono. Cada importación queda como una "base de datos" vinculada a un negocio.
- **Facturas**: foto desde el móvil (botón *Hacer foto*) o PDF. La IA (Claude) lee fecha, proveedor/cliente, NIF, base, IVA, IRPF y total. Después se revisan una tras otra con el cálculo de IVA/IRPF automático.
- **Gestora**: elige año y trimestre y descarga un **PDF único** (portada con resumen + índice + cada factura con su referencia) y un **Excel** (Resumen, Gastos, Ingresos).
- **Tareas**: pendientes por negocio, con prioridad y fecha límite.

## Puesta en marcha (local)

```bash
npm install
cp .env.example .env      # y rellena los valores
npx prisma db push        # crea la base de datos SQLite
npm run dev               # http://localhost:3000
```

Variables de `.env`:

| Variable | Para qué |
|---|---|
| `APP_PASSWORD` | Contraseña para entrar al panel |
| `SESSION_SECRET` | Cadena aleatoria larga para firmar la sesión (`openssl rand -hex 32`) |
| `ANTHROPIC_API_KEY` | Clave de la API de Claude ([console.anthropic.com](https://console.anthropic.com)). Sin ella se puede subir y rellenar a mano |
| `ANTHROPIC_MODEL` | Modelo para leer facturas (por defecto `claude-opus-5-5`) |
| `DATABASE_URL` | Base de datos (SQLite en local) |
| `STORAGE_DIR` | Carpeta donde se guardan fotos y PDFs |

La lectura con IA usa `fallbacks: "default"`: si el modelo rechaza un documento por sus filtros de seguridad, la API lo reintenta automáticamente con otro modelo.

## Despliegue

La app guarda datos en **SQLite** (`prisma/dev.db`) y archivos en **`storage/uploads`**. Ambos necesitan disco persistente:

- **VPS / Railway / Fly.io / Render con volumen**: funciona tal cual. `npm run build && npm start`, con `DATABASE_URL` y `STORAGE_DIR` apuntando al volumen.
- **Vercel u otro serverless** (sin disco persistente):
  1. En `prisma/schema.prisma` cambia `provider = "sqlite"` por `"postgresql"` y usa un `DATABASE_URL` de Postgres (Supabase, Neon…).
  2. Sustituye `src/lib/storage.ts` (4 funciones) por un almacenamiento de objetos (Supabase Storage, S3, Vercel Blob).

Haz copias de seguridad de la base de datos y de la carpeta de archivos: ahí están las facturas.

## Notas

- Los importes del 303/130 son **orientativos**; la gestoría debe validarlos.
- Las fotos se giran según EXIF, se reducen a 2200 px y se guardan como JPEG. Si un iPhone envía HEIC y falla, cambia en Ajustes → Cámara → Formatos a "Más compatible".
- Archivos `.xls` antiguos: guárdalos como `.xlsx` antes de importarlos.
