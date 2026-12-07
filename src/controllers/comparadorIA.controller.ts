import type { Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../utils/AppError";
import { prisma } from "../utils/prisma";
import { consultarIA } from "../lib/ia";
import {
  COMPARACION_MOCK,
  ESQUEMA_COMPARACION,
  cargarProductosComparacion,
  instruccionesComparacion,
  mensajeComparacion,
  sanearComparacion,
} from "../utils/comparacionIA";

// Comparacion de dos productos escrita por la IA (boton "Comparar con IA" del comparador).
// Se guarda en comparaciones_ia: si ya existe para el mismo par, idioma y datos, se devuelve sin llamar a la API.

const pedidoSchema = z.object({
  ids: z
    .tuple([z.coerce.number().int().positive(), z.coerce.number().int().positive()])
    .refine(([a, b]) => a !== b, "Elegí dos productos distintos"),
  idioma: z.enum(["es", "en"]).catch("es"),
});

export interface RespuestaComparacionIA {
  resumen: string;
  opciones: { idProducto: number; texto: string }[]; // para quien conviene cada producto
}

// Limite de comparaciones NUEVAS por IP (las guardadas y las que fallan no cuentan): el endpoint
// es publico y comparte el cupo de la API con el analisis de fotos del admin.
// Responde 429 con codigo LIMITE_COMPARACIONES; un 429 sin ese codigo es que la IA se quedo sin cupo.
const MAX_NUEVAS_POR_HORA = 10;
const HORA_MS = 60 * 60 * 1000;
const nuevasPorIp = new Map<string, number[]>();

const recientesDe = (ip: string) => (nuevasPorIp.get(ip) ?? []).filter((t) => Date.now() - t < HORA_MS);

function controlarLimite(ip: string) {
  if (recientesDe(ip).length >= MAX_NUEVAS_POR_HORA) {
    throw new AppError(
      429,
      "Hiciste muchas comparaciones con IA seguidas. Probá de nuevo en un rato",
      "LIMITE_COMPARACIONES",
    );
  }
}

// Se anota solo cuando la comparacion se genero bien
function registrarComparacion(ip: string) {
  nuevasPorIp.set(ip, [...recientesDe(ip), Date.now()]);
}

// POST /api/comparador/ia  { ids: [idA, idB], idioma: "es" | "en" }
export async function compararConIA(req: Request, res: Response<RespuestaComparacionIA>) {
  const { ids, idioma } = pedidoSchema.parse(req.body);

  const productos = await cargarProductosComparacion(ids, idioma);
  if (productos.length !== 2) throw new AppError(404, "Alguno de los productos no existe o no está disponible");
  const [a, b] = productos;
  const { mensaje, firma } = mensajeComparacion(a, b);

  const clave = { idProductoA: a.id, idProductoB: b.id, idioma };
  const guardada = await prisma.comparacionIA.findUnique({
    where: { idProductoA_idProductoB_idioma: clave },
  });

  let textos = guardada?.firma === firma ? guardada : null;
  if (!textos) {
    const ip = req.ip ?? "desconocida";
    controlarLimite(ip);
    const respuesta = await consultarIA({
      mensaje,
      instrucciones: instruccionesComparacion(idioma),
      esquema: ESQUEMA_COMPARACION,
      mock: COMPARACION_MOCK,
    });
    const nuevos = sanearComparacion(respuesta);
    if (!nuevos) throw new AppError(502, "La IA devolvió una respuesta inválida. Probá de nuevo");

    textos = await prisma.comparacionIA.upsert({
      where: { idProductoA_idProductoB_idioma: clave },
      create: { ...clave, firma, ...nuevos },
      update: { firma, ...nuevos },
    });
    registrarComparacion(ip);
  }

  res.json({
    resumen: textos.resumen,
    opciones: [
      { idProducto: a.id, texto: textos.eligeA },
      { idProducto: b.id, texto: textos.eligeB },
    ],
  });
}
