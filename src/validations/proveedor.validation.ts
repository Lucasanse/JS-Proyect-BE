import { z } from "zod";
import { componenteSchema } from "./adminProductos.validation";

// GET /api/admin/proveedor/productos
export const listarProveedorQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().min(1).max(100).optional(),
  categoria: z.string().trim().min(1).max(200).optional(),
  marca: z.string().trim().min(1).max(100).optional(),
  estado: z.enum(["todos", "publicados", "sin_publicar"]).default("todos"),
  conStock: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
});

// MARGEN: % de ganancia sobre el costo. FIJO: precio final con IVA, en la moneda elegida.
const margen = {
  modo: z.literal("MARGEN"),
  margen: z.coerce
    .number({ error: "La ganancia debe ser un número" })
    .min(0, "La ganancia no puede ser negativa")
    .max(1000, "La ganancia es demasiado alta")
    .transform((n) => Math.round(n * 100) / 100),
};
const fijo = {
  modo: z.literal("FIJO"),
  precio: z.coerce
    .number({ error: "El precio debe ser un número" })
    .min(0.01, "El precio debe ser mayor a 0")
    .max(99_999_999.99, "El precio es demasiado alto")
    .transform((n) => Math.round(n * 100) / 100),
  moneda: z.enum(["ARS", "USD"]).default("ARS"),
};

// PATCH /api/admin/proveedor/productos/:id/precio
export const precioReventaSchema = z.discriminatedUnion("modo", [z.object(margen), z.object(fijo)], {
  error: "Elegí cómo calcular el precio",
});

const item = {
  id: z.coerce.number().int().positive(), // id de Elit
  idCategoria: z.coerce.number({ error: "Elegí una categoría" }).int().positive("Elegí una categoría"),
  componente: componenteSchema.nullable().default(null), // null = no es un componente de PC
};

// POST /api/admin/proveedor/importar
export const importarSchema = z.object({
  productos: z
    .array(z.discriminatedUnion("modo", [z.object({ ...item, ...margen }), z.object({ ...item, ...fijo })]))
    .min(1, "Elegí al menos un producto")
    .max(100, "Podés publicar hasta 100 productos por vez")
    .refine((l) => new Set(l.map((p) => p.id)).size === l.length, { message: "Hay productos repetidos" }),
});
