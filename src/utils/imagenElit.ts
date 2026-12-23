import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { prisma } from "./prisma";
import { hostDeElit } from "../lib/elit";
import {
  CARPETA_IMAGENES,
  MAX_MB_IMAGEN,
  RUTA_PUBLICA_IMAGENES,
  borrarImagenLocal,
} from "../middlewares/subirImagen";

// Las fotos de los productos de Elit se copian a este servidor: si la tienda usara la URL de Elit,
// cualquier cliente podria ver de que mayorista viene el producto.

const TIMEOUT_MS = 15_000;

// Elit manda las fotos como application/octet-stream: el formato se reconoce por los primeros bytes
function extensionDe(b: Buffer): string | null {
  const texto = (desde: number, hasta: number) => b.toString("latin1", desde, hasta);
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ".jpg";
  if (texto(1, 4) === "PNG" && b[0] === 0x89) return ".png";
  if (texto(0, 4) === "RIFF" && texto(8, 12) === "WEBP") return ".webp";
  if (/^GIF8[79]a$/.test(texto(0, 6))) return ".gif";
  if (texto(4, 12) === "ftypavif") return ".avif";
  return null;
}

// Descarga la foto y devuelve su URL publica (/uploads/imagenes/...). null si no se pudo.
export async function copiarImagenDeElit(url: string | null): Promise<string | null> {
  if (!url || !hostDeElit(url)) return null;
  try {
    const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok || !res.body) throw new Error(`respuesta ${res.status}`);

    const partes: Uint8Array[] = [];
    let total = 0;
    for await (const parte of res.body as unknown as AsyncIterable<Uint8Array>) {
      total += parte.length;
      if (total > MAX_MB_IMAGEN * 1024 * 1024) throw new Error("la imagen es demasiado pesada");
      partes.push(parte);
    }
    const contenido = Buffer.concat(partes);
    const extension = extensionDe(contenido);
    if (!extension) throw new Error("no es una imagen");

    const archivo = `${crypto.randomUUID()}${extension}`;
    await fs.promises.mkdir(CARPETA_IMAGENES, { recursive: true });
    await fs.promises.writeFile(path.join(CARPETA_IMAGENES, archivo), contenido);
    return `${RUTA_PUBLICA_IMAGENES}${archivo}`;
  } catch (error) {
    console.warn(`No se pudo copiar la imagen ${url}:`, error instanceof Error ? error.message : error);
    return null;
  }
}

// Productos de la tienda que todavia muestran la foto desde el servidor de Elit
export async function copiarImagenesPendientes() {
  const productos = await prisma.producto.findMany({
    where: { proveedor: { isNot: null }, imagenUrl: { startsWith: "http" } },
    select: { idProducto: true, imagenUrl: true },
  });
  for (const { idProducto, imagenUrl } of productos) {
    const local = await copiarImagenDeElit(imagenUrl);
    if (!local) continue;
    // Si el admin cambio la foto mientras se descargaba, queda la suya
    const { count } = await prisma.producto.updateMany({ where: { idProducto, imagenUrl }, data: { imagenUrl: local } });
    if (count === 0) await borrarImagenLocal(local);
  }
}
