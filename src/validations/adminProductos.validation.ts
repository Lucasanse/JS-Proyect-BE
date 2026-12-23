import { z } from "zod";

// campo: "el nombre", "la descripcion"... -> "Completa el nombre"
const texto = (campo: string, max: number) =>
  z
    .string({ error: `Completá ${campo}` })
    .trim()
    .min(1, `Completá ${campo}`)
    .max(max, `Máximo ${max} caracteres`);

// Nombre y descripcion en ingles. null = el producto no tiene traduccion (se borra si existia).
const traduccionSchema = z.object({
  nombre: texto("el nombre en inglés", 200),
  descripcion: texto("la descripción en inglés", 5000),
});

// "" se toma como "sin imagen". Se aceptan URLs http/https o la ruta de una imagen guardada
// en este servidor (/uploads/imagenes/<archivo>, como las del seed y las que sube el admin).
const imagenLocalSchema = z.string().regex(/^\/uploads\/imagenes\/[\w.-]+$/, "La URL de la imagen no es válida");
const imagenUrlSchema = z.preprocess(
  (v) => (v === "" ? null : v),
  z
    .union([imagenLocalSchema, z.url({ protocol: /^https?$/ })], { error: "La URL de la imagen no es válida" })
    .pipe(z.string().max(1000))
    .nullable(),
);

// Datos de componente de PC. null = el producto no es un componente (se borran si existian).
// Los atributos sin valor no se mandan; que pertenezcan al tipo y que los numericos
// sean numeros se valida en el controller, porque depende de lo que hay en la base.
export const componenteSchema = z.object({
  idTipoComponente: z.coerce.number({ error: "Elegí el tipo de componente" }).int().positive("Elegí el tipo de componente"),
  wattsRequeridos: z.coerce
    .number({ error: "El consumo debe ser un número" })
    .int("El consumo debe ser un número entero")
    .min(0, "El consumo no puede ser negativo")
    .max(2000, "El consumo es demasiado alto"),
  atributos: z
    .array(
      z.object({
        idAtributo: z.coerce.number().int().positive(),
        valor: z.string().trim().min(1, "Completá el valor").max(100, "Máximo 100 caracteres"),
      }),
    )
    .max(50)
    .refine((lista) => new Set(lista.map((a) => a.idAtributo)).size === lista.length, {
      message: "Hay atributos repetidos",
    })
    .default([]),
});

// POST /api/admin/productos y PUT /api/admin/productos/:id
export const productoSchema = z.object({
  nombre: texto("el nombre", 200),
  descripcion: texto("la descripción", 5000),
  idMarca: z.coerce.number({ error: "Elegí una marca" }).int().positive("Elegí una marca"),
  idCategoria: z.coerce.number({ error: "Elegí una categoría" }).int().positive("Elegí una categoría"),
  // Moneda en la que el admin cargo "precio". En USD el producto queda anclado al dolar.
  moneda: z.enum(["ARS", "USD"]).default("ARS"),
  // Decimal(10, 2) en la base
  precio: z.coerce
    .number({ error: "El precio debe ser un número" })
    .positive("El precio debe ser mayor a 0")
    .max(99_999_999.99, "El precio es demasiado alto")
    .transform((p) => Math.round(p * 100) / 100),
  // Si "precio" ya incluye el IVA y con que alicuota (21 o 10,5)
  ivaIncluido: z.boolean({ error: "ivaIncluido debe ser true o false" }).default(false),
  alicuotaIva: z.coerce
    .number({ error: "Elegí la alícuota de IVA" })
    .refine((a) => a === 21 || a === 10.5, { message: "La alícuota de IVA tiene que ser 21 o 10,5" })
    .default(21),
  stock: z.coerce
    .number({ error: "El stock debe ser un número" })
    .int("El stock debe ser un número entero")
    .min(0, "El stock no puede ser negativo")
    .max(1_000_000, "El stock es demasiado alto"),
  imagenUrl: imagenUrlSchema.default(null),
  // Logo de "nuevo ingreso". Si no viene: al crear queda en true, al editar no se toca
  nuevoIngreso: z.boolean({ error: "nuevoIngreso debe ser true o false" }).optional(),
  traduccionEn: traduccionSchema.nullable().default(null),
  componente: componenteSchema.nullable().default(null),
});

// PATCH /api/admin/productos/:id  (solo los campos que se quieren cambiar)
export const productoParcialSchema = z
  .object({
    ...productoSchema.shape,
    moneda: z.enum(["ARS", "USD"]).optional(),
    // Sin default: si no vienen, no se tocan
    ivaIncluido: z.boolean({ error: "ivaIncluido debe ser true o false" }).optional(),
    alicuotaIva: z.coerce
      .number({ error: "Elegí la alícuota de IVA" })
      .refine((a) => a === 21 || a === 10.5, { message: "La alícuota de IVA tiene que ser 21 o 10,5" })
      .optional(),
    imagenUrl: imagenUrlSchema,
    traduccionEn: traduccionSchema.nullable(),
    componente: componenteSchema.nullable(),
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: "No se envió ningún campo para modificar" });

export type ProductoInput = z.infer<typeof productoSchema>;
export type ProductoParcialInput = z.infer<typeof productoParcialSchema>;

// POST /api/admin/productos/componente-ia
// Datos con los que la IA identifica el producto. idTipoComponente: el que ya eligio el admin (opcional).
export const componenteIaSchema = z.object({
  nombre: texto("el nombre", 200),
  marca: z.string().trim().max(100).default(""),
  codigo: z.string().trim().max(200).default(""), // SKU del fabricante
  descripcion: z.string().trim().max(5000).default(""),
  idTipoComponente: z.coerce.number().int().positive().nullish(),
});

// POST /api/admin/marcas
export const marcaSchema = z.object({
  nombre: texto("el nombre de la marca", 100),
});

// PATCH /api/admin/productos/:id/destacado
export const destacadoSchema = z.object({
  destacado: z.boolean({ error: "destacado debe ser true o false" }),
});

// PATCH /api/admin/productos/:id/nuevo-ingreso
export const nuevoIngresoSchema = z.object({
  nuevoIngreso: z.boolean({ error: "nuevoIngreso debe ser true o false" }),
});

// PUT /api/admin/productos/:id/oferta
// PORCENTAJE: valor = % de descuento (1 a 99). PRECIO_FINAL: valor = precio final con IVA, en pesos.
// inicio y fin son opcionales ("" o null = sin fecha).
const fechaOpcional = z.preprocess(
  (v) => (v === "" || v === undefined ? null : v),
  z.coerce.date({ error: "La fecha no es válida" }).nullable(),
);
export const ofertaSchema = z
  .object({
    tipo: z.enum(["PORCENTAJE", "PRECIO_FINAL"], { error: "Elegí el tipo de oferta" }),
    valor: z.coerce
      .number({ error: "El valor de la oferta debe ser un número" })
      .positive("El valor de la oferta debe ser mayor a 0")
      .max(99_999_999.99, "El valor es demasiado alto")
      .transform((n) => Math.round(n * 100) / 100),
    inicio: fechaOpcional,
    fin: fechaOpcional,
  })
  .refine((o) => o.tipo !== "PORCENTAJE" || (o.valor >= 1 && o.valor <= 99), {
    message: "El porcentaje tiene que estar entre 1 y 99",
    path: ["valor"],
  })
  .refine((o) => !o.inicio || !o.fin || o.inicio < o.fin, {
    message: "La fecha de fin tiene que ser posterior a la de inicio",
    path: ["fin"],
  })
  .refine((o) => !o.fin || o.fin > new Date(), {
    message: "La fecha de fin ya pasó",
    path: ["fin"],
  });

// PATCH /api/admin/productos/:id/estado
export const estadoSchema = z.object({
  activo: z.boolean({ error: "activo debe ser true o false" }),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive("Id no válido"),
});

// GET /api/admin/productos?q=&estado=&categoria=&page=&limit=
export const listarAdminQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().min(1).max(100).optional(),
  categoria: z.coerce.number().int().min(1).optional(),
  estado: z.enum(["todos", "activos", "inactivos"]).default("todos"),
  // destacados = solo los destacados; ofertas = solo los que tienen una oferta cargada (vigente o no);
  // elit = solo los que vienen del mayorista
  filtro: z.enum(["destacados", "ofertas", "elit"]).optional(),
});
