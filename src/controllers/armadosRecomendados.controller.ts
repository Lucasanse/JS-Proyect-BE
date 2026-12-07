import type { Request, Response } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../utils/prisma";
import { AppError } from "../utils/AppError";
import { mapearResumen } from "../utils/producto.mapper";
import {
  PASO_MONITOR,
  PASO_PERIFERICOS,
  TIPOS_ARMADOR,
  faltantesDe,
  incompatibilidadesDe,
  validarConfiguracion,
  type ComponenteArmado,
} from "../utils/armador.compatibilidad";
import type {
  ArmadoRecomendadoAdmin,
  ArmadoRecomendadoDto,
  ComponenteRecomendado,
  EstadoComponenteRecomendado,
  ProductoArmador,
} from "../utils/armador.types";
import {
  armarValidacion,
  cargarSeleccion,
  componentesDe,
  crearIncludeArmador,
  mapearArmador,
  rechazar,
  type ProductoCargado,
  type ProductoConAtributos,
} from "./armador.controller";
import { langQuerySchema } from "../validations/armador.validation";
import {
  armadoRecomendadoParcialSchema,
  armadoRecomendadoSchema,
  idArmadoSchema,
  ordenArmadosSchema,
} from "../validations/armadosRecomendados.validation";

// Armados recomendados de la guia del armador (/armar-pc/guia): Oficina, Estudio, Gamer...
// Se arman con productos del catalogo y se muestran con los precios, ofertas y stock de hoy.
// El publico ve los activos; el admin los crea, edita, ordena y oculta (rutas con requireAdmin).

const ORDEN_PASOS: string[] = [...TIPOS_ARMADOR, PASO_MONITOR, PASO_PERIFERICOS];
const ordenArmados = [{ orden: "asc" as const }, { idArmado: "asc" as const }];
const redondear = (n: number) => Math.round(n * 100) / 100;

const crearIncludeArmado = (lang: string) =>
  ({
    componentes: { include: { producto: { include: crearIncludeArmador(lang) } } },
  }) satisfies Prisma.ArmadoRecomendadoInclude;

type ArmadoConComponentes = Prisma.ArmadoRecomendadoGetPayload<{
  include: ReturnType<typeof crearIncludeArmado>;
}>;

function estadoDe(p: ProductoConAtributos, cantidad: number): EstadoComponenteRecomendado {
  if (!p.activo) return "INACTIVO";
  if (p.stock === 0) return "SIN_STOCK";
  return p.stock < cantidad ? "STOCK_INSUFICIENTE" : "OK";
}

// Un producto que dejo de ser parte del armador (ej. el admin le cambio la categoria) no se puede
// mapear con sus reglas: se muestra igual, como no disponible, para que se vea que hay que cambiarlo.
function cargarComponente(p: ProductoConAtributos, cantidad: number): { cargado: ProductoCargado; usable: boolean } {
  try {
    return { cargado: mapearArmador(p, cantidad), usable: true };
  } catch {
    const producto: ProductoArmador = { ...mapearResumen(p), paso: PASO_PERIFERICOS, watts: 0, especificaciones: [] };
    return { cargado: { producto, cantidad, componente: null }, usable: false };
  }
}

// Componentes con stock que pueden reemplazar a uno que falta. Se cargan una sola vez por pedido
// y solo si algun armado tiene un componente sin stock o desactivado.
function crearBuscadorReemplazos(lang: string) {
  let candidatos: Promise<ProductoCargado[]> | null = null;
  const cargar = () =>
    (candidatos ??= prisma.producto
      .findMany({
        where: { activo: true, stock: { gt: 0 }, componentePC: { tipoComponente: { nombre: { in: [...TIPOS_ARMADOR] } } } },
        include: crearIncludeArmador(lang),
        orderBy: [{ precio: "asc" }, { idProducto: "asc" }],
      })
      .then((ps) => ps.map((p) => mapearArmador(p))));

  // El del mismo tipo, con stock para la cantidad, compatible con el resto, que no deje el armado
  // incompleto (ej. un procesador sin video en un armado sin placa de video) y de precio mas parecido
  return async (faltante: ProductoCargado, resto: ComponenteArmado[], idsDelArmado: Set<number>) => {
    const original = faltante.componente;
    if (!original) return null;
    const faltabanAntes = faltantesDe([...resto, original]).length;
    const opciones = (await cargar()).filter(({ producto, componente }) => {
      if (componente!.tipo !== original.tipo || idsDelArmado.has(producto.id) || producto.stock < faltante.cantidad) {
        return false;
      }
      const candidato = { ...componente!, cantidad: faltante.cantidad };
      return (
        incompatibilidadesDe(candidato, resto).length === 0 && faltantesDe([...resto, candidato]).length <= faltabanAntes
      );
    });
    const precio = faltante.producto.precioFinal;
    opciones.sort((a, b) => Math.abs(a.producto.precioFinal - precio) - Math.abs(b.producto.precioFinal - precio));
    return opciones[0]?.producto ?? null;
  };
}

async function mapearArmado(
  a: ArmadoConComponentes,
  lang: string,
  buscarReemplazo: ReturnType<typeof crearBuscadorReemplazos>,
): Promise<ArmadoRecomendadoDto> {
  const items = a.componentes
    .map((c) => ({ ...cargarComponente(c.producto, c.cantidad), estado: estadoDe(c.producto, c.cantidad) }))
    .map((i) => (i.usable ? i : { ...i, estado: "INACTIVO" as const }))
    .sort((x, y) => ORDEN_PASOS.indexOf(x.cargado.producto.paso) - ORDEN_PASOS.indexOf(y.cargado.producto.paso));

  const cargados = items.map((i) => i.cargado);
  const { incompatibilidades, faltantes, potencia } = validarConfiguracion(componentesDe(cargados));
  const idsDelArmado = new Set(cargados.map((c) => c.producto.id));
  // Los reemplazos se eligen compatibles con los componentes que si se pueden comprar
  const disponibles = componentesDe(items.filter((i) => i.estado === "OK").map((i) => i.cargado));

  const componentes: ComponenteRecomendado[] = [];
  for (const { cargado, estado } of items) {
    const resto = disponibles.filter((c) => c.id !== cargado.producto.id);
    componentes.push({
      producto: cargado.producto,
      cantidad: cargado.cantidad,
      estado,
      reemplazo: estado === "OK" ? null : await buscarReemplazo(cargado, resto, idsDelArmado),
    });
  }

  const suma = (precio: (p: ProductoArmador) => number) =>
    redondear(componentes.reduce((acc, c) => acc + precio(c.producto) * c.cantidad, 0));
  const valida = incompatibilidades.length === 0;
  const completa = faltantes.length === 0;
  const en = lang === "en";

  return {
    id: a.idArmado,
    nombre: (en && a.nombreEN) || a.nombre,
    descripcion: (en && a.descripcionEN) || a.descripcion,
    icono: a.icono,
    orden: a.orden,
    activo: a.activo,
    componentes,
    total: suma((p) => p.precio),
    totalFinal: suma((p) => p.precioFinal),
    totalSinOferta: suma((p) => p.oferta?.precioOriginal ?? p.precio),
    totalFinalSinOferta: suma((p) => p.oferta?.precioFinalOriginal ?? p.precioFinal),
    potencia,
    valida,
    completa,
    disponible: valida && completa && componentes.every((c) => c.estado === "OK"),
  };
}

async function mapearArmados(armados: ArmadoConComponentes[], lang: string) {
  const buscarReemplazo = crearBuscadorReemplazos(lang);
  const dtos: ArmadoRecomendadoDto[] = [];
  for (const a of armados) dtos.push(await mapearArmado(a, lang, buscarReemplazo));
  return dtos;
}

const mapearAdmin = (a: ArmadoConComponentes, dto: ArmadoRecomendadoDto): ArmadoRecomendadoAdmin => ({
  ...dto,
  textos: { nombre: a.nombre, nombreEN: a.nombreEN, descripcion: a.descripcion, descripcionEN: a.descripcionEN },
});

async function armadoAdmin(idArmado: number, lang: string) {
  const armado = await prisma.armadoRecomendado.findUnique({ where: { idArmado }, include: crearIncludeArmado(lang) });
  if (!armado) throw new AppError(404, "Armado recomendado no encontrado");
  const [dto] = await mapearArmados([armado], lang);
  return mapearAdmin(armado, dto);
}

// Valida los componentes elegidos en el armador: tienen que estar activos, ser compatibles y
// formar un armado completo (lo que se recomienda tiene que poder comprarse). El stock no se exige:
// el armado avisa en la tienda si a un componente le falta.
async function validarComponentes(res: Response, seleccion: { idProducto: number; cantidad: number }[]) {
  const cargados = await cargarSeleccion(seleccion);
  const validacion = armarValidacion(cargados);
  if (!validacion.valida) {
    rechazar(res, "El armado tiene componentes incompatibles", validacion);
    return null;
  }
  if (!validacion.completa) {
    rechazar(res, "Un armado recomendado tiene que estar completo: faltan componentes obligatorios", validacion);
    return null;
  }
  return cargados.map((c) => ({ idProducto: c.producto.id, cantidad: c.cantidad }));
}

// GET /api/armador/recomendados?lang=  (publico: solo los activos, en orden)
export async function listarRecomendados(req: Request, res: Response<ArmadoRecomendadoDto[]>) {
  const { lang } = langQuerySchema.parse(req.query);
  const armados = await prisma.armadoRecomendado.findMany({
    where: { activo: true },
    include: crearIncludeArmado(lang),
    orderBy: ordenArmados,
  });
  res.json(await mapearArmados(armados, lang));
}

// GET /api/admin/armados-recomendados?lang=  (incluye los ocultos)
export async function listarRecomendadosAdmin(req: Request, res: Response<ArmadoRecomendadoAdmin[]>) {
  const { lang } = langQuerySchema.parse(req.query);
  const armados = await prisma.armadoRecomendado.findMany({ include: crearIncludeArmado(lang), orderBy: ordenArmados });
  const dtos = await mapearArmados(armados, lang);
  res.json(armados.map((a, i) => mapearAdmin(a, dtos[i])));
}

// POST /api/admin/armados-recomendados?lang=  { nombre, nombreEN?, descripcion, descripcionEN?, icono, activo?, seleccion }
// Va al final de la lista.
export async function crearRecomendado(req: Request, res: Response) {
  const { lang } = langQuerySchema.parse(req.query);
  const { seleccion, ...datos } = armadoRecomendadoSchema.parse(req.body);
  const componentes = await validarComponentes(res, seleccion);
  if (!componentes) return;

  const ultimo = await prisma.armadoRecomendado.aggregate({ _max: { orden: true } });
  const armado = await prisma.armadoRecomendado.create({
    data: { ...datos, orden: (ultimo._max.orden ?? -1) + 1, componentes: { create: componentes } },
  });
  res.status(201).json(await armadoAdmin(armado.idArmado, lang));
}

// PATCH /api/admin/armados-recomendados/:id?lang=  (textos, icono, activo y/o seleccion)
// Con "seleccion" se reemplazan todos los componentes.
export async function actualizarRecomendado(req: Request, res: Response) {
  const { lang } = langQuerySchema.parse(req.query);
  const { id } = idArmadoSchema.parse(req.params);
  const { seleccion, ...datos } = armadoRecomendadoParcialSchema.parse(req.body);
  const existe = await prisma.armadoRecomendado.count({ where: { idArmado: id } });
  if (!existe) throw new AppError(404, "Armado recomendado no encontrado");

  const componentes = seleccion ? await validarComponentes(res, seleccion) : undefined;
  if (componentes === null) return;

  await prisma.armadoRecomendado.update({
    where: { idArmado: id },
    data: {
      ...datos,
      ...(componentes && { componentes: { deleteMany: {}, create: componentes } }),
    },
  });
  res.json(await armadoAdmin(id, lang));
}

// DELETE /api/admin/armados-recomendados/:id
export async function eliminarRecomendado(req: Request, res: Response) {
  const { id } = idArmadoSchema.parse(req.params);
  const { count } = await prisma.armadoRecomendado.deleteMany({ where: { idArmado: id } });
  if (count === 0) throw new AppError(404, "Armado recomendado no encontrado");
  res.status(204).end();
}

// PUT /api/admin/armados-recomendados/orden?lang=  { ids }  -> el orden queda segun la posicion en la lista
export async function ordenarRecomendados(req: Request, res: Response<ArmadoRecomendadoAdmin[]>) {
  const { ids } = ordenArmadosSchema.parse(req.body);
  const existentes = await prisma.armadoRecomendado.findMany({ select: { idArmado: true } });
  const todos = new Set(existentes.map((a) => a.idArmado));
  if (new Set(ids).size !== ids.length || ids.length !== todos.size || ids.some((id) => !todos.has(id))) {
    throw new AppError(400, "La lista tiene que tener todos los armados recomendados, una sola vez cada uno");
  }
  await prisma.$transaction(
    ids.map((idArmado, orden) => prisma.armadoRecomendado.update({ where: { idArmado }, data: { orden } })),
  );
  await listarRecomendadosAdmin(req, res);
}
