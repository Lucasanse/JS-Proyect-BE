import { z } from "zod";

// Imagen subida a este servidor (POST /api/admin/carrusel/imagen) o una URL http/https
const imagenUrlSchema = z
  .union([z.string().regex(/^\/uploads\/imagenes\/[\w.-]+$/), z.url({ protocol: /^https?$/ })], {
    error: "Subí una imagen para el carrusel",
  })
  .pipe(z.string().max(1000));

// Texto opcional: "" se guarda como null
const textoOpcional = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().max(max, `Máximo ${max} caracteres`).nullable(),
  );

// A donde lleva el clic: una ruta del FE (/productos?oferta=true) o una URL http/https
const enlaceSchema = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z
    .union([z.string().trim().regex(/^\/[^\s]*$/), z.url({ protocol: /^https?$/ })], {
      error: "El enlace tiene que ser una ruta (ej. /productos) o una URL http/https",
    })
    .pipe(z.string().max(500))
    .nullable(),
);

// POST /api/admin/carrusel
export const slideSchema = z.object({
  imagenUrl: imagenUrlSchema,
  titulo: textoOpcional(120).default(null),
  subtitulo: textoOpcional(250).default(null),
  enlace: enlaceSchema.default(null),
  activo: z.boolean({ error: "activo debe ser true o false" }).default(true),
});

// PATCH /api/admin/carrusel/:id  (solo los campos que cambian)
export const slideParcialSchema = z
  .object({
    imagenUrl: imagenUrlSchema,
    titulo: textoOpcional(120),
    subtitulo: textoOpcional(250),
    enlace: enlaceSchema,
    activo: z.boolean({ error: "activo debe ser true o false" }),
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: "No se envió ningún campo para modificar" });

// PUT /api/admin/carrusel/orden  { ids: [3, 1, 2] }  (todas las imagenes, en el orden nuevo)
export const ordenSchema = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1).max(100),
});

export const idSlideSchema = z.object({
  id: z.coerce.number().int().positive("Id no válido"),
});
