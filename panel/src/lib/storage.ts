import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Las rutas son de datos en tiempo de ejecución: turbopackIgnore evita que el build intente empaquetarlas.
const ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_DIR || "./storage/uploads");

/** Guarda un archivo en storage/uploads/<carpeta>/ y devuelve la ruta relativa. */
export async function saveFile(folder: string, data: Buffer, ext: string) {
  const dir = path.join(/*turbopackIgnore: true*/ ROOT, folder);
  await mkdir(/*turbopackIgnore: true*/ dir, { recursive: true });
  const rel = `${folder}/${randomUUID()}.${ext}`;
  await writeFile(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ ROOT, rel), data);
  return rel;
}

function safePath(rel: string) {
  const full = path.resolve(/*turbopackIgnore: true*/ ROOT, rel);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("Ruta no válida");
  return full;
}

export const readStoredFile = (rel: string) => readFile(/*turbopackIgnore: true*/ safePath(rel));

export async function deleteStoredFile(rel: string) {
  await unlink(/*turbopackIgnore: true*/ safePath(rel)).catch(() => {});
}
