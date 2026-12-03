import type { Request, Response } from "express";
import type { SlideCarrusel } from "@prisma/client";
import { prisma } from "../utils/prisma";
import { AppError } from "../utils/AppError";
import { borrarImagenLocal } from "../middlewares/subirImagen";
import { idSlideSchema, ordenSchema, slideParcialSchema, slideSchema } from "../validations/carrusel.validation";

// Carrusel de imagenes del inicio. El publico ve solo las activas; el admin las carga desde
// /admin/carrusel (rutas con requireAuth + requireAdmin, ver routes/index.ts).

export interface SlideDto {
  id: number;
  imagenUrl: string;
  titulo: string | null;
  subtitulo: string | null;
  enlace: string | null;
  orden: number;
  activo: boolean;
}

const mapear = (s: SlideCarrusel): SlideDto => ({
  id: s.idSlide,
  imagenUrl: s.imagenUrl,
  titulo: s.titulo,
  subtitulo: s.subtitulo,
  enlace: s.enlace,
  orden: s.orden,
  activo: s.activo,
});

const ordenCarrusel = [{ orden: "asc" as const }, { idSlide: "asc" as const }];

async function buscarSlide(idSlide: number) {
  const slide = await prisma.slideCarrusel.findUnique({ where: { idSlide } });
  if (!slide) throw new AppError(404, "Imagen del carrusel no encontrada");
  return slide;
}

// Borra el archivo solo si ya no lo usa ninguna otra imagen del carrusel ni un producto
async function liberarImagen(url: string) {
  const [slides, productos] = await Promise.all([
    prisma.slideCarrusel.count({ where: { imagenUrl: url } }),
    prisma.producto.count({ where: { imagenUrl: url } }),
  ]);
  if (slides + productos === 0) await borrarImagenLocal(url);
}

// GET /api/carrusel
export async function listarSlides(_req: Request, res: Response<SlideDto[]>) {
  const slides = await prisma.slideCarrusel.findMany({ where: { activo: true }, orderBy: ordenCarrusel });
  res.json(slides.map(mapear));
}

// GET /api/admin/carrusel  (incluye las ocultas)
export async function listarSlidesAdmin(_req: Request, res: Response<SlideDto[]>) {
  const slides = await prisma.slideCarrusel.findMany({ orderBy: ordenCarrusel });
  res.json(slides.map(mapear));
}

// POST /api/admin/carrusel  { imagenUrl, titulo?, subtitulo?, enlace?, activo? }  (va al final)
export async function crearSlide(req: Request, res: Response<SlideDto>) {
  const datos = slideSchema.parse(req.body);
  const ultimo = await prisma.slideCarrusel.aggregate({ _max: { orden: true } });
  const slide = await prisma.slideCarrusel.create({ data: { ...datos, orden: (ultimo._max.orden ?? -1) + 1 } });
  res.status(201).json(mapear(slide));
}

// PATCH /api/admin/carrusel/:id
export async function actualizarSlide(req: Request, res: Response<SlideDto>) {
  const { id } = idSlideSchema.parse(req.params);
  const datos = slideParcialSchema.parse(req.body);
  const anterior = await buscarSlide(id);
  const slide = await prisma.slideCarrusel.update({ where: { idSlide: id }, data: datos });
  if (datos.imagenUrl && datos.imagenUrl !== anterior.imagenUrl) await liberarImagen(anterior.imagenUrl);
  res.json(mapear(slide));
}

// DELETE /api/admin/carrusel/:id
export async function eliminarSlide(req: Request, res: Response) {
  const { id } = idSlideSchema.parse(req.params);
  const slide = await buscarSlide(id);
  await prisma.slideCarrusel.delete({ where: { idSlide: id } });
  await liberarImagen(slide.imagenUrl);
  res.status(204).end();
}

// PUT /api/admin/carrusel/orden  { ids }  -> el orden queda segun la posicion en la lista
export async function ordenarSlides(req: Request, res: Response<SlideDto[]>) {
  const { ids } = ordenSchema.parse(req.body);
  const existentes = await prisma.slideCarrusel.findMany({ select: { idSlide: true } });
  const todos = new Set(existentes.map((s) => s.idSlide));
  if (new Set(ids).size !== ids.length || ids.length !== todos.size || ids.some((id) => !todos.has(id))) {
    throw new AppError(400, "La lista tiene que tener todas las imágenes del carrusel, una sola vez cada una");
  }
  await prisma.$transaction(
    ids.map((idSlide, orden) => prisma.slideCarrusel.update({ where: { idSlide }, data: { orden } })),
  );
  const slides = await prisma.slideCarrusel.findMany({ orderBy: ordenCarrusel });
  res.json(slides.map(mapear));
}
