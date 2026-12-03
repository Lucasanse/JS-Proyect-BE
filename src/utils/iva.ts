import type { Prisma } from "@prisma/client";

// IVA de los precios. Todo se cobra con IVA (Factura B: el IVA va incluido en lo cobrado).
// - Productos: el admin carga el precio con o sin IVA (ivaIncluido) y elige la alicuota (21 o 10,5).
// - Servicios (armador y servicio tecnico): igual que los productos, y ademas pueden ser exentos (alicuota 0).

export const ALICUOTAS_IVA = [21, 10.5] as const;
export const ALICUOTA_GENERAL = 21;
export const ALICUOTAS_SERVICIOS = [21, 10.5, 0] as const; // 0 = exento

const redondear = (n: number) => Math.round(n * 100) / 100;
const numero = (v: Prisma.Decimal | number) => Number(v);

export interface PreciosIva {
  neto: number; // sin IVA
  final: number; // con IVA: lo que se cobra
  alicuotaIva: number;
}

// El valor cargado se respeta tal cual (si se cargo con IVA, el final es exactamente ese)
export function conIva(precio: Prisma.Decimal | number, ivaIncluido: boolean, alicuota: Prisma.Decimal | number): PreciosIva {
  const base = numero(precio);
  const a = numero(alicuota);
  const factor = 1 + a / 100;
  return ivaIncluido
    ? { neto: redondear(base / factor), final: base, alicuotaIva: a }
    : { neto: base, final: redondear(base * factor), alicuotaIva: a };
}

// ─── Ofertas ─────────────────────────────────────────────────────────
// Un producto esta en oferta si tiene ofertaTipo y la fecha actual cae entre ofertaInicio y ofertaFin
// (cualquiera de las dos puede faltar: sin inicio arranca ya, sin fin dura hasta que el admin la quite).
//  - PORCENTAJE:   ofertaValor = % de descuento (1 a 99) sobre el precio final.
//  - PRECIO_FINAL: ofertaValor = precio final con IVA que paga el cliente (menor al precio normal).
// Al vencer, preciosProducto vuelve solo al precio normal: no hace falta ningun proceso que la quite.

export const TIPOS_OFERTA = ["PORCENTAJE", "PRECIO_FINAL"] as const;
export type TipoOferta = (typeof TIPOS_OFERTA)[number];

export interface DatosOferta {
  ofertaTipo: string | null;
  ofertaValor: Prisma.Decimal | number | null;
  ofertaInicio: Date | null;
  ofertaFin: Date | null;
}

export const ofertaVigente = (p: DatosOferta, ahora = new Date()) =>
  !!p.ofertaTipo &&
  p.ofertaValor !== null &&
  (!p.ofertaInicio || p.ofertaInicio <= ahora) &&
  (!p.ofertaFin || p.ofertaFin > ahora);

// Filtro de Prisma equivalente a ofertaVigente (para listar los productos en oferta)
export const whereOfertaVigente = (ahora = new Date()): Prisma.ProductoWhereInput => ({
  ofertaTipo: { not: null },
  ofertaValor: { not: null },
  AND: [
    { OR: [{ ofertaInicio: null }, { ofertaInicio: { lte: ahora } }] },
    { OR: [{ ofertaFin: null }, { ofertaFin: { gt: ahora } }] },
  ],
});

export interface PreciosProducto extends PreciosIva {
  // Precios sin la oferta (null si no hay una vigente). neto/final ya tienen el descuento aplicado.
  sinOferta: { neto: number; final: number } | null;
  porcentajeOff: number | null; // % de descuento redondeado, para el badge "% OFF"
}

type ProductoConPrecio = DatosOferta & {
  precio: Prisma.Decimal | number;
  ivaIncluido: boolean;
  alicuotaIva: Prisma.Decimal | number;
};

// Lo que se cobra por un producto: con IVA y, si hay una oferta vigente, con el descuento.
// Lo usan el catalogo, el carrito, el checkout, las ventas y los PDF, asi todos cobran lo mismo.
export function preciosProducto(p: ProductoConPrecio, ahora = new Date()): PreciosProducto {
  const normal = conIva(p.precio, p.ivaIncluido, p.alicuotaIva);
  const sinOferta = { ...normal, sinOferta: null, porcentajeOff: null };
  if (!ofertaVigente(p, ahora)) return sinOferta;

  const valor = numero(p.ofertaValor!);
  const final = redondear(p.ofertaTipo === "PORCENTAJE" ? normal.final * (1 - valor / 100) : valor);
  // Una oferta que no baja el precio (ej. precio final mayor al normal porque cambio la cotizacion) no aplica
  if (!(final > 0 && final < normal.final)) return sinOferta;

  return {
    neto: redondear(final / (1 + normal.alicuotaIva / 100)),
    final,
    alicuotaIva: normal.alicuotaIva,
    sinOferta: { neto: normal.neto, final: normal.final },
    porcentajeOff: Math.round((1 - final / normal.final) * 100),
  };
}

export const preciosServicio = (s: {
  precio: Prisma.Decimal | number | null;
  ivaIncluido: boolean;
  alicuotaIva: Prisma.Decimal | number;
}) => conIva(s.precio ?? 0, s.ivaIncluido, s.alicuotaIva);

// IVA incluido en un importe con IVA
export const ivaContenido = (final: number, alicuota: number) => redondear(final - final / (1 + alicuota / 100));
