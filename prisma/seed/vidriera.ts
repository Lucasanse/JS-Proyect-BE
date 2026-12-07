// "Vidriera" del inicio: productos en oferta, destacados, nuevos ingresos y las imagenes del carrusel.
// Se cargan una sola vez (si el admin ya cargo alguna oferta, destacado, nuevo ingreso o imagen, no se toca nada de eso).
// Las fechas de las ofertas son relativas al dia en que se corre el seed, asi siempre hay ofertas vigentes.

import fs from "node:fs";
import path from "node:path";
import type { PrismaClient } from "@prisma/client";
import { CARPETA_IMAGENES, RUTA_PUBLICA_IMAGENES } from "../../src/middlewares/subirImagen";
import { preciosProducto } from "../../src/utils/iva";

// [nombre, tipo, valor, dias hasta el inicio (null = ya empezo), dias hasta el fin (null = sin fin)]
// PRECIO_FINAL: el valor es el % de descuento con el que se calcula el precio final (redondeado a ...999).
type OfertaSeed = [nombre: string, tipo: "PORCENTAJE" | "PRECIO_FINAL", valor: number, inicio: number | null, fin: number | null];

const OFERTAS: OfertaSeed[] = [
  ["Ryzen 7 7800X3D", "PORCENTAJE", 15, -2, 7],
  ["GeForce RTX 5070 Windforce OC 12GB", "PRECIO_FINAL", 12, -1, 10],
  ["Fury Beast 32GB (2x16GB) DDR5 6000", "PORCENTAJE", 20, -3, 3],
  ["Mouse G502 HERO", "PRECIO_FINAL", 25, null, null],
  ["Mouse Viper V3 Pro", "PORCENTAJE", 10, -1, 14],
  ["Mouse PRO X Superlight 2", "PORCENTAJE", 20, -2, 4],
  ["Auriculares Cloud III Wireless", "PORCENTAJE", 25, -4, 5],
  ["Auriculares WH-1000XM5", "PRECIO_FINAL", 18, -1, 10],
  ['Monitor ROG Strix XG27ACMES 27" QHD 255Hz', "PORCENTAJE", 12, -2, 6],
  ['Monitor Odyssey OLED G6 27" QHD 360Hz', "PORCENTAJE", 15, -1, 8],
  ["Kraken Core 240 RGB", "PORCENTAJE", 30, -5, 2],
  ["Core i5-14400F", "PORCENTAJE", 10, null, null],
  ["Lancool 216", "PORCENTAJE", 15, -1, 9],
  ["PC Gamer Ryzen 7 7800X3D RTX 5070", "PRECIO_FINAL", 10, -2, 12],
  // Programada (empieza en 2 dias) y vencida ayer: se ven en el admin, no en la tienda
  ["Ryzen 5 7600", "PORCENTAJE", 20, 2, 9],
  ["MacBook Air M2", "PORCENTAJE", 10, -10, -1],
];

const DESTACADOS = [
  "GeForce RTX 5070 Gaming Trio OC White",
  "Ryzen 7 7800X3D",
  "PC Gamer Ryzen 7 7800X3D RTX 5070",
  "ROG Zephyrus G16 Core Ultra 9 RTX 5070",
  'Monitor Odyssey OLED G6 27" QHD 360Hz',
  "Mouse PRO X Superlight 2",
  "Auriculares WH-1000XM5",
  "TUF Gaming GeForce RTX 5070 Ti 16GB",
  "Fury Beast 32GB (2x16GB) DDR5 6000",
  "MacBook Air M2",
];

// Banners del carrusel: disenos SVG guardados en el repo (prisma/demo/carrusel), con las fotos embebidas
// ya comprimidas. El seed los copia a uploads/imagenes, asi la demo anda sin internet.
const CARPETA_BANNERS = path.join(__dirname, "..", "demo", "carrusel");

interface SlideSeed {
  archivo: string; // en prisma/demo/carrusel
  titulo: string | null; // el texto que el FE muestra encima (null = el diseno ya trae el texto)
  subtitulo: string | null;
  enlace: string | ((categorias: Map<string, number>) => string);
}

const SLIDES: SlideSeed[] = [
  { archivo: "navidad-ofertas.svg", titulo: null, subtitulo: null, enlace: "/productos?oferta=true" },
  {
    archivo: "auriculares-ofertas.svg",
    titulo: null,
    subtitulo: null,
    // El id de la categoria se busca por nombre (puede cambiar entre bases)
    enlace: (categorias) => `/productos?categoria=${categorias.get("Auriculares")}&oferta=true`,
  },
  {
    archivo: "servicio-tecnico.svg",
    titulo: "Servicio técnico",
    subtitulo: "Tenés algun inconveniente? traelo al local",
    enlace: "/servicio-tecnico",
  },
];

// Banners que generaba una version anterior del seed: si el carrusel solo tiene esos, se reemplazan
const BANNERS_VIEJOS = ["seed-carrusel-ofertas.svg", "seed-carrusel-armador.svg", "seed-carrusel-servicio.svg"];

const CANTIDAD_NUEVOS = 12;

const dias = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

export async function cargarVidriera(prisma: PrismaClient) {
  // Ofertas
  if ((await prisma.producto.count({ where: { ofertaTipo: { not: null } } })) > 0) {
    console.log("Las ofertas ya estaban cargadas.");
  } else {
    let cargadas = 0;
    for (const [nombre, tipo, valor, inicio, fin] of OFERTAS) {
      const p = await prisma.producto.findFirst({ where: { nombre, activo: true } });
      if (!p) continue;
      // PRECIO_FINAL: precio final con IVA redondeado para abajo a ...999 (ej. 1.012.000 -> 1.011.999)
      const normal = preciosProducto(p).final;
      const ofertaValor = tipo === "PORCENTAJE" ? valor : Math.floor((normal * (1 - valor / 100)) / 1000) * 1000 - 1;
      await prisma.producto.update({
        where: { idProducto: p.idProducto },
        data: {
          ofertaTipo: tipo,
          ofertaValor,
          ofertaInicio: inicio === null ? null : dias(inicio),
          ofertaFin: fin === null ? null : dias(fin),
        },
      });
      cargadas++;
    }
    console.log(`Ofertas cargadas: ${cargadas}.`);
  }

  // Destacados
  if ((await prisma.producto.count({ where: { destacado: true } })) > 0) {
    console.log("Los destacados ya estaban cargados.");
  } else {
    const { count } = await prisma.producto.updateMany({
      where: { nombre: { in: DESTACADOS }, activo: true },
      data: { destacado: true },
    });
    console.log(`Productos destacados: ${count}.`);
  }

  // Nuevos ingresos: los ultimos productos cargados (activos y con stock)
  if ((await prisma.producto.count({ where: { nuevoIngreso: true } })) > 0) {
    console.log("Los nuevos ingresos ya estaban cargados.");
  } else {
    const ultimos = await prisma.producto.findMany({
      where: { activo: true, stock: { gt: 0 } },
      orderBy: { idProducto: "desc" },
      take: CANTIDAD_NUEVOS,
      select: { idProducto: true },
    });
    const { count } = await prisma.producto.updateMany({
      where: { idProducto: { in: ultimos.map((p) => p.idProducto) } },
      data: { nuevoIngreso: true },
    });
    console.log(`Nuevos ingresos: ${count}.`);
  }

  // Ya no existe la pagina /ofertas (ahora es un filtro del catalogo): se corrigen los enlaces viejos
  await prisma.slideCarrusel.updateMany({ where: { enlace: "/ofertas" }, data: { enlace: "/productos?oferta=true" } });

  // Carrusel. Los archivos se copian siempre (por si se borro uploads/); las imagenes se cargan solo
  // si el carrusel esta vacio o tiene solo los banners de una version anterior del seed.
  fs.mkdirSync(CARPETA_IMAGENES, { recursive: true });
  for (const s of SLIDES) fs.copyFileSync(path.join(CARPETA_BANNERS, s.archivo), path.join(CARPETA_IMAGENES, `seed-banner-${s.archivo}`));

  const slides = await prisma.slideCarrusel.findMany({ select: { imagenUrl: true } });
  const soloViejos = slides.length > 0 && slides.every((s) => BANNERS_VIEJOS.some((v) => s.imagenUrl.endsWith(v)));
  if (slides.length > 0 && !soloViejos) {
    console.log("El carrusel ya estaba cargado.");
    return;
  }
  if (soloViejos) {
    await prisma.slideCarrusel.deleteMany();
    for (const v of BANNERS_VIEJOS) fs.rmSync(path.join(CARPETA_IMAGENES, v), { force: true });
  }
  const categorias = new Map((await prisma.categoria.findMany()).map((c) => [c.nombre, c.idCategoria]));
  for (const [orden, s] of SLIDES.entries()) {
    await prisma.slideCarrusel.create({
      data: {
        imagenUrl: `${RUTA_PUBLICA_IMAGENES}seed-banner-${s.archivo}`,
        titulo: s.titulo,
        subtitulo: s.subtitulo,
        enlace: typeof s.enlace === "string" ? s.enlace : s.enlace(categorias),
        orden,
      },
    });
  }
  console.log(`Carrusel: ${SLIDES.length} imágenes.`);
}
