import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import type { RequestHandler } from "express";
import { AppError } from "../utils/AppError";

// Todo lo que sube o genera el BE va en <raiz del proyecto>/uploads, separado por carpetas:
//   uploads/imagenes   imagenes de productos: server.ts las sirve como estaticos en /uploads/imagenes
//   uploads/documentos PDF de presupuestos y facturas: NO son publicos, se descargan con sesion
// (process.cwd() y no __dirname para que sea la misma carpeta con tsx y con el build en dist/)
export const CARPETA_UPLOADS = path.resolve(process.cwd(), "uploads");
export const CARPETA_IMAGENES = path.join(CARPETA_UPLOADS, "imagenes");
export const CARPETA_DOCUMENTOS = path.join(CARPETA_UPLOADS, "documentos");
// Parte de la URL publica de una imagen: <servidor>/uploads/imagenes/<archivo>
export const RUTA_PUBLICA_IMAGENES = "/uploads/imagenes/";

export const MAX_MB_IMAGEN = 5;

const EXTENSIONES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

// Campo "imagen" de un form multipart. El nombre del archivo es aleatorio
// para que no se pisen dos imagenes con el mismo nombre original.
function crearSubida(extensiones: Record<string, string>, mensajeFormato: string) {
  return multer({
    storage: multer.diskStorage({
      // Se crea la carpeta si no existe (por ejemplo, en un clon nuevo del repo)
      destination: (_req, _file, cb) =>
        fs.mkdir(CARPETA_IMAGENES, { recursive: true }, (err) => cb(err, CARPETA_IMAGENES)),
      filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${extensiones[file.mimetype]}`),
    }),
    limits: { fileSize: MAX_MB_IMAGEN * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (extensiones[file.mimetype]) cb(null, true);
      else cb(new AppError(400, mensajeFormato));
    },
  }).single("imagen");
}

export const subirImagen = crearSubida(EXTENSIONES, "Formato de imagen no permitido. Usá JPG, PNG, WEBP, GIF o AVIF");

// Banners del carrusel: ademas aceptan SVG (los disenos exportados de Canva, por ejemplo)
const subidaBanner = crearSubida(
  { ...EXTENSIONES, "image/svg+xml": ".svg" },
  "Formato de imagen no permitido. Usá JPG, PNG, WEBP, GIF, AVIF o SVG",
);

// Un SVG puede traer codigo (scripts, eventos, links a otros sitios). Se aceptan solo los que son
// dibujos: sin <script>, sin atributos on...=, y con links internos (#id) o imagenes embebidas (data:image).
export function svgSeguro(contenido: string): boolean {
  if (!/<svg[\s>]/i.test(contenido)) return false;
  // Las imagenes embebidas en base64 se sacan antes de revisar, para no confundir su contenido con codigo
  const sinImagenes = contenido.replace(/data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=\s]*/gi, "data:image");
  if (/<(script|foreignObject|iframe|object|embed)\b|<!ENTITY|<!DOCTYPE|javascript:/i.test(sinImagenes)) return false;
  if (/\son[a-z]+\s*=/i.test(sinImagenes)) return false;
  const links = [...sinImagenes.matchAll(/href\s*=\s*["']([^"']*)["']/gi)].map((m) => m[1].trim());
  return links.every((l) => l.startsWith("#") || l === "data:image");
}

export const subirImagenBanner: RequestHandler = (req, res, next) => {
  subidaBanner(req, res, async (err) => {
    if (err || req.file?.mimetype !== "image/svg+xml") return next(err);
    const contenido = await fs.promises.readFile(req.file.path, "utf8");
    if (svgSeguro(contenido)) return next();
    await fs.promises.unlink(req.file.path).catch(() => {});
    next(new AppError(400, "El SVG tiene código o enlaces externos y no se puede usar. Exportalo de nuevo como imagen."));
  });
};

// Fotos para analizar con IA (campo "fotos", hasta MAX_FOTOS_IA). Quedan en memoria y no
// se guardan en disco: solo se usan para el análisis. Son los formatos que acepta Gemini.
export const MAX_FOTOS_IA = 5;

const FORMATOS_IA = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);

export const subirFotosIA = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MB_IMAGEN * 1024 * 1024, files: MAX_FOTOS_IA },
  fileFilter: (_req, file, cb) => {
    if (FORMATOS_IA.has(file.mimetype)) cb(null, true);
    else cb(new AppError(400, "Formato de foto no permitido. Usá JPG, PNG, WEBP o HEIC"));
  },
}).array("fotos", MAX_FOTOS_IA);

// Si la URL apunta a una imagen subida a este servidor, devuelve la ruta del archivo.
// Las URLs externas (pegadas a mano por el admin) devuelven null.
function archivoLocalDe(url: string | null | undefined): string | null {
  if (!url) return null;
  const i = url.indexOf(RUTA_PUBLICA_IMAGENES);
  if (i === -1) return null;
  const nombre = path.basename(url.slice(i + RUTA_PUBLICA_IMAGENES.length));
  return path.join(CARPETA_IMAGENES, nombre);
}

// Borra del disco una imagen subida. No falla si ya no existe.
export async function borrarImagenLocal(url: string | null | undefined) {
  const archivo = archivoLocalDe(url);
  if (archivo) await fs.promises.rm(archivo, { force: true });
}
