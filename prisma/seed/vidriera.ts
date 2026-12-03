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

interface SlideSeed {
  archivo: string;
  titulo: string;
  subtitulo: string;
  enlace: string;
  colores: [string, string, string]; // fondo, fondo 2, acento
  dibujo: string; // SVG del lado derecho
}

// Dibujos simples (lado derecho del banner); el texto lo pone el FE encima de la imagen
const CHIP = `<g transform="translate(1130 110)" fill="none" stroke="#fff" stroke-width="10" opacity=".9">
  <rect x="0" y="0" width="280" height="280" rx="28"/><rect x="70" y="70" width="140" height="140" rx="14" fill="#ffffff22"/>
  ${[40, 100, 160, 220].map((v) => `<path d="M${v} 0v-50M${v} 280v50M0 ${v}h-50M280 ${v}h50"/>`).join("")}
</g>`;
const ETIQUETA = `<g transform="translate(1120 90)" opacity=".95">
  <path d="M0 40 40 0h200l60 60v200l-40 40H40L0 260z" fill="#ffffff22" stroke="#fff" stroke-width="10"/>
  <circle cx="80" cy="80" r="22" fill="#fff"/>
  <text x="150" y="230" font-family="Arial, sans-serif" font-size="120" font-weight="800" fill="#fff" text-anchor="middle">%</text>
</g>`;
const LLAVE = `<g transform="translate(1150 100) rotate(20 150 150)" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".9">
  <path d="M60 300 190 170"/><circle cx="230" cy="110" r="70"/><path d="M230 40v70h70" stroke-width="12"/>
</g>`;

const SLIDES: SlideSeed[] = [
  {
    archivo: "seed-carrusel-ofertas.svg",
    titulo: "Ofertas de la semana",
    subtitulo: "Hasta 30% OFF en componentes, monitores y periféricos",
    enlace: "/productos?oferta=true",
    colores: ["#7f2830", "#a6363f", "#e3a33b"],
    dibujo: ETIQUETA,
  },
  {
    archivo: "seed-carrusel-armador.svg",
    titulo: "Armá tu PC a medida",
    subtitulo: "Elegí cada componente y chequeamos la compatibilidad por vos",
    enlace: "/armar-pc",
    colores: ["#241b1e", "#4f7f94", "#dae8ee"],
    dibujo: CHIP,
  },
  {
    archivo: "seed-carrusel-servicio.svg",
    titulo: "Servicio técnico",
    subtitulo: "Reparación, limpieza y formateo con seguimiento online",
    enlace: "/servicio-tecnico",
    colores: ["#2d3a40", "#4f7f94", "#e3a33b"],
    dibujo: LLAVE,
  },
];

// Fondo del banner (1600x500): degrade, circulos y grilla. Lado izquierdo libre para el texto.
function banner({ colores: [a, b, acento], dibujo }: SlideSeed): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="500" viewBox="0 0 1600 500">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
    <pattern id="p" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0v40" fill="none" stroke="#ffffff" stroke-opacity=".06"/></pattern>
  </defs>
  <rect width="1600" height="500" fill="url(#g)"/>
  <rect width="1600" height="500" fill="url(#p)"/>
  <circle cx="1450" cy="-40" r="300" fill="${acento}" opacity=".25"/>
  <circle cx="1000" cy="560" r="260" fill="#ffffff" opacity=".07"/>
  ${dibujo}
</svg>`;
}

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

  // Carrusel: las imagenes se generan en uploads/imagenes (la demo anda sin internet)
  if ((await prisma.slideCarrusel.count()) > 0) {
    console.log("El carrusel ya estaba cargado.");
    return;
  }
  fs.mkdirSync(CARPETA_IMAGENES, { recursive: true });
  for (const [orden, s] of SLIDES.entries()) {
    fs.writeFileSync(path.join(CARPETA_IMAGENES, s.archivo), banner(s), "utf8");
    await prisma.slideCarrusel.create({
      data: {
        imagenUrl: `${RUTA_PUBLICA_IMAGENES}${s.archivo}`,
        titulo: s.titulo,
        subtitulo: s.subtitulo,
        enlace: s.enlace,
        orden,
      },
    });
  }
  console.log(`Carrusel: ${SLIDES.length} imágenes.`);
}
