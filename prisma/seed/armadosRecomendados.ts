import type { PrismaClient } from "@prisma/client";
import { armarValidacion, cargarSeleccion } from "../../src/controllers/armador.controller";
import type { IconoArmado } from "../../src/validations/armadosRecomendados.validation";

// Armados recomendados de la guia del armador (/armar-pc/guia). Solo productos del catalogo demo,
// todos compatibles y con stock: el seed lo verifica con las mismas reglas del armador.
// Los procesadores elegidos traen cooler: el armador no tiene paso de refrigeracion.

interface ArmadoSeed {
  nombre: string;
  descripcion: string;
  en: { nombre: string; descripcion: string };
  icono: IconoArmado;
  componentes: { nombre: string; cantidad?: number }[];
}

export const armadosRecomendados: ArmadoSeed[] = [
  {
    nombre: "Oficina",
    descripcion: "Para navegar, mails, Office y videollamadas. Usa el video del procesador y es lo más barato posible.",
    en: {
      nombre: "Office",
      descripcion:
        "For browsing, email, Office and video calls. Uses the processor's built-in graphics and keeps the cost as low as possible.",
    },
    icono: "maletin",
    componentes: [
      { nombre: "PRO H610M-S WiFi DDR4" },
      { nombre: "Core i5-13400" },
      { nombre: "Premier 16GB DDR4 3200" },
      { nombre: "Versa H18" },
      { nombre: "NV3 500GB NVMe" },
      { nombre: "CX550 Bronze" },
    ],
  },
  {
    nombre: "Estudio",
    descripcion: "Clases virtuales, programación básica y muchas pestañas abiertas a la vez. Buena relación precio/rendimiento.",
    en: {
      nombre: "Study",
      descripcion: "Online classes, basic programming and lots of tabs open at once. Great value for money.",
    },
    icono: "libro",
    componentes: [
      { nombre: "B650M Gaming Plus WiFi" },
      { nombre: "Ryzen 5 8600G" },
      { nombre: "Fury Beast 16GB DDR5", cantidad: 2 },
      { nombre: "S100 TG Micro-ATX" },
      { nombre: "NV3 1TB NVMe" },
      { nombre: "MWE 550 Bronze" },
    ],
  },
  {
    nombre: "Gamer gama baja",
    descripcion: "Juegos competitivos como CS2, Valorant o Fortnite en 1080p con calidad media.",
    en: {
      nombre: "Entry-level gaming",
      descripcion: "Competitive games like CS2, Valorant or Fortnite at 1080p on medium settings.",
    },
    icono: "joystick",
    componentes: [
      { nombre: "B550M DS3H AC" },
      { nombre: "Ryzen 5 5600" },
      { nombre: "T-Create Expert 16GB (2x8GB) DDR4 3200" },
      { nombre: "Versa H18" },
      { nombre: "Dual Radeon RX 6600 V3 8GB" },
      { nombre: "NV3 1TB NVMe" },
      { nombre: "MWE 550 Bronze" },
    ],
  },
  {
    nombre: "Gamer gama media",
    descripcion: "Juegos actuales en 1080p con calidad alta o en 1440p con calidad media.",
    en: {
      nombre: "Mid-range gaming",
      descripcion: "Current games at 1080p on high settings or 1440p on medium.",
    },
    icono: "rayo",
    componentes: [
      { nombre: "B650M Gaming Plus WiFi" },
      { nombre: "Ryzen 5 7500F" },
      { nombre: "Fury Beast 32GB (2x16GB) DDR5 6000" },
      { nombre: "Lancool 216" },
      { nombre: "GeForce RTX 5060 Ti 16GB" },
      { nombre: "SSD 990 EVO 1TB" },
      { nombre: "P650G" },
    ],
  },
  {
    nombre: "Gamer gama alta",
    descripcion: "1440p o 4K en ultra, streaming y monitores de alta tasa de refresco.",
    en: {
      nombre: "High-end gaming",
      descripcion: "1440p or 4K on ultra, streaming and high refresh rate monitors.",
    },
    icono: "cohete",
    componentes: [
      { nombre: "MAG B650 Tomahawk WiFi" },
      { nombre: "Ryzen 7 7700" },
      { nombre: "Vengeance RGB 32GB (2x16GB) DDR5 6400" },
      { nombre: "4000D Airflow" },
      { nombre: "TUF Gaming GeForce RTX 5070 Ti 16GB" },
      { nombre: "WD Black SN850X 2TB" },
      { nombre: "Focus GX 850 ATX 3.1" },
    ],
  },
  {
    nombre: "Diseño y edición",
    descripcion:
      "Edición de video, diseño 3D y renderizado: mucha memoria RAM, buen procesador y espacio para tus proyectos.",
    en: {
      nombre: "Design & editing",
      descripcion: "Video editing, 3D design and rendering: plenty of RAM, a strong processor and room for your projects.",
    },
    icono: "paleta",
    componentes: [
      { nombre: "B650 Gaming Plus WiFi" },
      { nombre: "Ryzen 7 7700" },
      { nombre: "Dominator Titanium 64GB (2x32GB) DDR5 6600" },
      { nombre: "CH560 Digital" },
      { nombre: "GeForce RTX 4070" },
      { nombre: "990 PRO 2TB" },
      { nombre: "Barracuda 2TB" },
      { nombre: "RM750e" },
    ],
  },
  {
    nombre: "Multimedia / HTPC",
    descripcion: "PC chica y silenciosa para series, películas y emuladores, ideal al lado de la tele.",
    en: {
      nombre: "Multimedia / HTPC",
      descripcion: "A small, quiet PC for shows, movies and emulators, perfect next to your TV.",
    },
    icono: "televisor",
    componentes: [
      { nombre: "MPG B650I Edge WiFi" },
      { nombre: "Ryzen 5 8600G" },
      { nombre: "Fury Beast 16GB DDR5" },
      { nombre: "Ridge Mini ITX" },
      { nombre: "P310 1TB" },
      { nombre: "SP750" },
    ],
  },
];

// Solo en una base sin armados recomendados: despues son del admin (no se pisan sus cambios).
// Si un armado no es compatible o esta incompleto, el seed falla: hay que corregir la lista de arriba.
export async function cargarArmadosRecomendados(prisma: PrismaClient) {
  if ((await prisma.armadoRecomendado.count()) > 0) {
    console.log("Los armados recomendados ya estaban cargados (no se modifican).");
    return;
  }

  for (const [orden, armado] of armadosRecomendados.entries()) {
    const seleccion: { idProducto: number; cantidad: number }[] = [];
    for (const c of armado.componentes) {
      const producto = await prisma.producto.findFirst({ where: { nombre: c.nombre }, select: { idProducto: true } });
      if (!producto) throw new Error(`Armado "${armado.nombre}": no existe el producto "${c.nombre}"`);
      seleccion.push({ idProducto: producto.idProducto, cantidad: c.cantidad ?? 1 });
    }

    const cargados = await cargarSeleccion(seleccion);
    const validacion = armarValidacion(cargados);
    if (!validacion.valida || !validacion.completa) {
      const problemas = [
        ...validacion.incompatibilidades.map((i) => i.motivo),
        ...validacion.faltantes.map((f) => `falta ${f.tipo}`),
      ];
      throw new Error(`Armado "${armado.nombre}" no es válido: ${problemas.join("; ")}`);
    }
    const sinStock = cargados.filter((c) => c.producto.stock < c.cantidad).map((c) => c.producto.nombre);
    if (sinStock.length) console.warn(`Armado "${armado.nombre}": sin stock suficiente de ${sinStock.join(", ")}`);

    await prisma.armadoRecomendado.create({
      data: {
        nombre: armado.nombre,
        nombreEN: armado.en.nombre,
        descripcion: armado.descripcion,
        descripcionEN: armado.en.descripcion,
        icono: armado.icono,
        orden,
        componentes: { create: seleccion },
      },
    });
    console.log(
      `Armado recomendado "${armado.nombre}": ${cargados.length} productos, $${validacion.total} sin IVA, ${validacion.potencia.consumo} W.`,
    );
  }
}
