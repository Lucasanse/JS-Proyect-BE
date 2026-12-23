import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { AppError } from "./AppError";
import { ALICUOTAS_IVA } from "./iva";
import { usdAPesos } from "./cotizacion";
import { notificarPresetsAfectados } from "./notificaciones";
import { copiarImagenesPendientes } from "./imagenElit";
import { elitConfigurado, traerCatalogo, type ProductoElit } from "../lib/elit";

// Copia local del catalogo de Elit y su sincronizacion:
//  - Completa: una vez por dia (es la unica que detecta los productos que Elit dejo de vender).
//  - Incremental: cada ELIT_SYNC_INTERVALO_MIN minutos, solo lo que cambio.
// Despues de cada una se actualizan el stock y el precio de los productos que ya estan en la tienda.
//  - Puntual: antes de cada pago, los productos de Elit que se van a comprar (ver refrescarAntesDePagar).
// Cada 5 minutos son unas 8.700 consultas por mes (la documentacion de Elit habla de un limite de 20.000).
const INTERVALO_MS = (Number(process.env.ELIT_SYNC_INTERVALO_MIN) || 5) * 60_000;
const COMPLETA_CADA_MS = 24 * 60 * 60_000;
// La API no aclara en que zona horaria lee "actualizacion": se pide desde 4 horas antes (Argentina es UTC-3)
// para no perder cambios. Recibir algunos repetidos no molesta.
const MARGEN_INCREMENTAL_MS = 4 * 60 * 60_000;
const MAX_PRECIO = 99_999_999.99;

const redondear = (n: number) => Math.round(n * 100) / 100;

// ─── Precios ─────────────────────────────────────────────────────────

interface Costo {
  costo: Prisma.Decimal | number;
  impuestoInterno: Prisma.Decimal | number;
}

// Costo sin IVA. El impuesto interno se suma al costo: lo cobra Elit y la tienda no lo discrimina.
export const costoNeto = (p: Costo) => Number(p.costo) * (1 + Number(p.impuestoInterno) / 100);

// La tienda solo maneja 21 y 10,5 (ver iva.ts)
export const ivaSoportado = (alicuota: Prisma.Decimal | number) =>
  (ALICUOTAS_IVA as readonly number[]).includes(Number(alicuota));

export type PrecioReventa =
  | { modo: "MARGEN"; margen: number }
  | { modo: "FIJO"; precio: number; moneda: "ARS" | "USD" }; // precio final, con IVA

// Campos de precio del Producto segun como lo quiere vender el admin
export async function datosDePrecio(
  p: Costo & { moneda: string; alicuotaIva: Prisma.Decimal | number },
  reventa: PrecioReventa,
) {
  const esMargen = reventa.modo === "MARGEN";
  const valor = esMargen ? redondear(costoNeto(p) * (1 + reventa.margen / 100)) : reventa.precio;
  const moneda = esMargen ? p.moneda : reventa.moneda;
  if (!(valor > 0)) throw new AppError(400, "El precio de venta tiene que ser mayor a 0");
  if (valor > MAX_PRECIO) throw new AppError(400, "El precio es demasiado alto");
  return {
    monedaBase: moneda,
    precio: moneda === "USD" ? await usdAPesos(valor) : valor,
    precioUsd: moneda === "USD" ? valor : null,
    ivaIncluido: !esMargen,
    alicuotaIva: Number(p.alicuotaIva),
  };
}

// ─── Sincronizacion ──────────────────────────────────────────────────

const enTandas = <T>(lista: T[], n: number) =>
  Array.from({ length: Math.ceil(lista.length / n) }, (_, i) => lista.slice(i * n, (i + 1) * n));

const CAMPOS = [
  "codigoAlfa", "codigoProducto", "nombre", "marca", "categoria", "subCategoria", "descripcion", "imagenUrl",
  "link", "costo", "moneda", "alicuotaIva", "impuestoInterno", "stock",
] as const satisfies readonly (keyof ProductoElit)[];

const valorComparable = (v: unknown) => (v instanceof Prisma.Decimal ? v.toNumber() : v);

// pedidos: que se le pidio a Elit. "todo" o una lista de ids: los que no vinieron es porque ya no los vende.
// "cambios" (incremental): que uno no venga solo significa que no cambio.
async function guardarCatalogo(productos: ProductoElit[], idsRecibidos: Set<number>, pedidos: "todo" | "cambios" | number[]) {
  const completa = pedidos === "todo";
  const guardados = await prisma.productoProveedor.findMany({
    where: completa ? undefined : { idElit: { in: Array.isArray(pedidos) ? pedidos : [...idsRecibidos] } },
  });
  const porId = new Map(guardados.map((g) => [g.idElit, g]));

  const faltantes = pedidos === "cambios" ? [] : guardados.filter((g) => g.disponible && !idsRecibidos.has(g.idElit));
  // Si de golpe falta mas de la mitad del catalogo, lo mas probable es un problema de Elit:
  // no se deja sin stock media tienda por eso.
  const disponibles = guardados.filter((g) => g.disponible).length;
  if (completa && (productos.length === 0 || (disponibles > 20 && faltantes.length > disponibles / 2))) {
    throw new AppError(502, "Elit devolvió muchos menos productos que antes. Se conserva la copia anterior.");
  }

  const nuevos = productos.filter((p) => !porId.has(p.idElit));
  const cambiados = productos.filter((p) => {
    const g = porId.get(p.idElit);
    return g && (!g.disponible || CAMPOS.some((c) => valorComparable(g[c]) !== p[c]));
  });

  for (const tanda of enTandas(nuevos, 500)) {
    await prisma.productoProveedor.createMany({ data: tanda, skipDuplicates: true });
  }
  for (const tanda of enTandas(cambiados, 100)) {
    await prisma.$transaction(
      tanda.map(({ idElit, ...datos }) =>
        prisma.productoProveedor.update({ where: { idElit }, data: { ...datos, disponible: true } }),
      ),
    );
  }
  for (const tanda of enTandas(faltantes, 1000)) {
    await prisma.productoProveedor.updateMany({
      where: { idElit: { in: tanda.map((f) => f.idElit) } },
      data: { disponible: false, stock: 0 },
    });
  }
}

// Lleva el stock y el precio de la copia a los productos de la tienda. Compara contra lo que hay en la base,
// asi si una sincronizacion se corta a la mitad la siguiente la completa.
async function actualizarPublicados(idsElit?: number[]) {
  const filas = await prisma.productoProveedor.findMany({
    where: { idProducto: { not: null }, idElit: idsElit && { in: idsElit } },
    include: { producto: true },
  });
  const sinStock: number[] = [];
  let fallidos = 0;

  for (const fila of filas) {
    const producto = fila.producto;
    if (!producto) continue;
    try {
      const cambios: Prisma.ProductoUpdateManyMutationInput = {};

      if (fila.modoPrecio === "MARGEN" && fila.margen !== null && Number(fila.costo) > 0 && ivaSoportado(fila.alicuotaIva)) {
        const valor = redondear(costoNeto(fila) * (1 + Number(fila.margen) / 100));
        const actual = Number(producto.monedaBase === "USD" ? producto.precioUsd : producto.precio);
        if (
          valor !== actual ||
          producto.monedaBase !== fila.moneda ||
          producto.ivaIncluido ||
          Number(producto.alicuotaIva) !== Number(fila.alicuotaIva)
        ) {
          Object.assign(cambios, await datosDePrecio(fila, { modo: "MARGEN", margen: Number(fila.margen) }));
        }
      }

      const cambioStock = fila.stock !== fila.stockAplicado;
      if (cambioStock) cambios.stock = fila.stock;
      if (Object.keys(cambios).length === 0) continue;

      await prisma.$transaction(async (tx) => {
        // Se confirma que el admin no haya cambiado el modo, el margen o el vinculo mientras tanto
        const { count } = await tx.productoProveedor.updateMany({
          where: { idElit: fila.idElit, idProducto: fila.idProducto, modoPrecio: fila.modoPrecio, margen: fila.margen },
          data: { stockAplicado: fila.stock },
        });
        if (count > 0) await tx.producto.update({ where: { idProducto: producto.idProducto }, data: cambios });
      });
      if (cambioStock && producto.activo && producto.stock > 0 && fila.stock === 0) sinStock.push(producto.idProducto);
    } catch (error) {
      fallidos++;
      console.error(`No se pudo actualizar el producto ${producto.idProducto} con los datos de Elit:`, error);
    }
  }

  await notificarPresetsAfectados(sinStock, "SIN_STOCK");
  if (fallidos > 0) throw new AppError(500, `No se pudieron actualizar ${fallidos} productos de la tienda con los datos de Elit.`);
}

const guardarEstado = (datos: Prisma.SincronizacionProveedorUncheckedUpdateInput) =>
  prisma.sincronizacionProveedor.upsert({
    where: { id: 1 },
    create: { id: 1, ...(datos as Prisma.SincronizacionProveedorUncheckedCreateInput) },
    update: datos,
  });

async function ejecutar(): Promise<boolean> {
  try {
    const inicio = new Date();
    const estado = await prisma.sincronizacionProveedor.findUnique({ where: { id: 1 } });
    const completa =
      !estado?.ultimaCompleta ||
      !estado.ultimoCambio ||
      inicio.getTime() - estado.ultimaCompleta.getTime() >= COMPLETA_CADA_MS;
    const desde = completa ? null : new Date(estado!.ultimoCambio!.getTime() - MARGEN_INCREMENTAL_MS);

    const catalogo = await traerCatalogo({ desde });
    if (catalogo.consultasRestantes !== null) await guardarEstado({ consultasRestantes: catalogo.consultasRestantes });
    if (catalogo.descartados > 0) console.warn(`Elit: ${catalogo.descartados} productos con datos inválidos, se omiten`);

    await guardarCatalogo(catalogo.productos, catalogo.idsRecibidos, completa ? "todo" : "cambios");
    await actualizarPublicados();
    await copiarImagenesPendientes();
    await guardarEstado({
      ultimaSincronizacion: new Date(),
      ultimoError: null,
      ...(completa && { ultimaCompleta: inicio }),
      ...(catalogo.ultimoCambio && { ultimoCambio: catalogo.ultimoCambio }),
    });
    return true;
  } catch (error) {
    const mensaje = error instanceof AppError ? error.message : "Error inesperado al sincronizar con Elit.";
    console.error("No se pudo sincronizar el catalogo de Elit:", error);
    await guardarEstado({ ultimoError: mensaje }).catch(() => {});
    return false;
  }
}

// Una sola sincronizacion a la vez: si ya hay una en curso, se espera esa
let enCurso: Promise<boolean> | null = null;
export function sincronizarProveedor(): Promise<boolean> {
  enCurso ??= ejecutar().finally(() => {
    enCurso = null;
  });
  return enCurso;
}

const TIMEOUT_PAGO_MS = 6_000;
const VIGENCIA_MS = 60_000; // no se vuelve a consultar un producto que se verifico hace menos de esto
const verificados = new Map<number, number>(); // idElit -> cuando se verifico

// Antes de un pago: trae el stock y el costo actuales de los productos de Elit que se van a comprar.
// Si Elit no responde a tiempo no se frena la venta: se sigue con lo de la ultima sincronizacion.
export async function refrescarAntesDePagar(idProductos: number[]) {
  if (!elitConfigurado() || idProductos.length === 0) return;
  try {
    const filas = await prisma.productoProveedor.findMany({
      where: { idProducto: { in: idProductos } },
      select: { idElit: true },
    });
    const ids = filas.map((f) => f.idElit).filter((id) => Date.now() - (verificados.get(id) ?? 0) > VIGENCIA_MS);
    if (ids.length === 0) return;

    const catalogo = await traerCatalogo({ ids, timeoutMs: TIMEOUT_PAGO_MS });
    await guardarCatalogo(catalogo.productos, catalogo.idsRecibidos, ids);
    await actualizarPublicados(ids);
    for (const id of ids) verificados.set(id, Date.now());
  } catch (error) {
    console.warn("No se pudo verificar con Elit antes del pago:", error instanceof Error ? error.message : error);
  }
}

export async function estadoProveedor() {
  const [estado, total] = await Promise.all([
    prisma.sincronizacionProveedor.findUnique({ where: { id: 1 } }),
    prisma.productoProveedor.count({ where: { disponible: true } }),
  ]);
  return {
    configurado: elitConfigurado(),
    sincronizando: enCurso !== null,
    ultimaSincronizacion: estado?.ultimaSincronizacion?.toISOString() ?? null,
    ultimoError: estado?.ultimoError ?? null,
    consultasRestantes: estado?.consultasRestantes ?? null,
    total,
  };
}

// Al arrancar solo consulta si ya paso el intervalo: reiniciar el servidor no gasta consultas de mas
export function iniciarCronProveedor() {
  if (!elitConfigurado()) {
    console.log("Elit: sin ELIT_USER_ID / ELIT_TOKEN en el .env, no se sincroniza el catálogo del proveedor");
    return;
  }
  // Productos publicados antes de que las fotos se copiaran a este servidor
  copiarImagenesPendientes().catch((e) => console.error("No se pudieron copiar las fotos de Elit:", e));
  const programar = (ms: number) => setTimeout(() => void ciclo(), ms).unref();
  const ciclo = async () => {
    await sincronizarProveedor();
    programar(INTERVALO_MS);
  };
  prisma.sincronizacionProveedor
    .findUnique({ where: { id: 1 } })
    .then((e) => programar(Math.max(0, (e?.ultimaSincronizacion?.getTime() ?? 0) + INTERVALO_MS - Date.now())))
    .catch(() => programar(INTERVALO_MS));
}
