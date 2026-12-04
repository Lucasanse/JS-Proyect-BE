import { z } from "zod";
import { seleccionSchema } from "./armador.validation";

// Iconos que puede tener un armado recomendado. El FE dibuja cada uno (ver IconoArmado.tsx).
export const ICONOS_ARMADO = ["maletin", "libro", "joystick", "rayo", "cohete", "paleta", "televisor"] as const;
export type IconoArmado = (typeof ICONOS_ARMADO)[number];

// Texto obligatorio en espanol; el ingles es opcional ("" se guarda como null y se muestra el espanol)
const textoOpcional = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().max(max, `Máximo ${max} caracteres`).nullable(),
  );

const campos = {
  nombre: z.string().trim().min(1, "El nombre es obligatorio").max(80, "Máximo 80 caracteres"),
  nombreEN: textoOpcional(80),
  descripcion: z.string().trim().min(1, "La descripción es obligatoria").max(400, "Máximo 400 caracteres"),
  descripcionEN: textoOpcional(400),
  icono: z.enum(ICONOS_ARMADO, { error: "Elegí un ícono de la lista" }),
  activo: z.boolean({ error: "activo debe ser true o false" }),
  // Los componentes se eligen en el armador, que ya chequea la compatibilidad; el BE la vuelve a validar
  seleccion: seleccionSchema.refine((s) => s.length > 0, { message: "El armado no tiene componentes" }),
};

// POST /api/admin/armados-recomendados
export const armadoRecomendadoSchema = z.object({
  ...campos,
  nombreEN: campos.nombreEN.default(null),
  descripcionEN: campos.descripcionEN.default(null),
  activo: campos.activo.default(true),
});

// PATCH /api/admin/armados-recomendados/:id  (solo lo que cambia)
export const armadoRecomendadoParcialSchema = z
  .object(campos)
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: "No se envió ningún campo para modificar" });

// PUT /api/admin/armados-recomendados/orden  { ids }  (todos, en el orden nuevo)
export const ordenArmadosSchema = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1).max(100),
});

export const idArmadoSchema = z.object({
  id: z.coerce.number().int().positive("Id no válido"),
});
