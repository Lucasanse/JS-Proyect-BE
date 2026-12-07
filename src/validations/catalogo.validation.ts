import { z } from "zod";

export const LIMIT_POR_DEFECTO = 12;
export const LIMIT_MAXIMO = 50;

// GET /api/productos
// Todos los filtros son opcionales y se combinan entre si y con la paginacion.
export const listarProductosQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(LIMIT_MAXIMO)
      .default(LIMIT_POR_DEFECTO),
    q: z.string().trim().min(1).max(100).optional(),
    categoria: z.coerce.number().int().min(1).optional(),
    marca: z.string().trim().min(1).max(100).optional(),
    precioMin: z.coerce.number().min(0).optional(),
    precioMax: z.coerce.number().min(0).optional(),
    // ?conStock=true -> solo productos con stock disponible
    conStock: z.literal("true").optional(),
    // ?oferta=true -> solo productos con una oferta vigente
    oferta: z.literal("true").optional(),
    // ?nuevo=true -> solo los que el admin marco como nuevo ingreso
    nuevo: z.literal("true").optional(),
    // ?orden=nuevos -> los ultimos que se cargaron primero (nuevos ingresos)
    orden: z.enum(["nuevos"]).optional(),
    lang: z.string().trim().toLowerCase().default("es"),
  })
  .refine(
    (f) =>
      f.precioMin === undefined ||
      f.precioMax === undefined ||
      f.precioMin <= f.precioMax,
    {
      message: "precioMin no puede ser mayor que precioMax",
      path: ["precioMin"],
    },
  );

export type ListarProductosQuery = z.infer<typeof listarProductosQuerySchema>;

// GET /api/marcas
// Si viene la categoria, solo se devuelven las marcas que tienen productos en ella.
// GET /api/productos/destacados
export const destacadosQuerySchema = z.object({
  lang: z.string().trim().toLowerCase().default("es"),
});

export const listarMarcasQuerySchema = z.object({
  categoria: z.coerce.number().int().min(1).optional(),
});

export const productoDetalleParamsSchema = z.object({
  id: z.coerce.number().int().positive("Id no valida"),
});

export const productoDetalleQuerySchema = z.object({
  lang: z.string().trim().toLowerCase().default("es"),
});
