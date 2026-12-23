import type { Request, Response } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../utils/prisma";
import { AppError } from "../utils/AppError";
import type { Paginado, ProductoProveedorAdmin } from "../utils/catalogo.types";
import { conIva, preciosProducto } from "../utils/iva";
import {
  costoNeto,
  datosDePrecio,
  estadoProveedor,
  ivaSoportado,
  sincronizarProveedor,
  type PrecioReventa,
} from "../utils/proveedor";
import { elitConfigurado } from "../lib/elit";
import { cargarCatalogoIA } from "../utils/analisisProducto";
import { componenteDeElit, consumosTipicos } from "../utils/componenteElit";
import { copiarImagenDeElit } from "../utils/imagenElit";
import { borrarImagenLocal } from "../middlewares/subirImagen";
import { guardarComponente } from "./adminProductos.controller";
import { idParamSchema, type ProductoInput } from "../validations/adminProductos.validation";
import { importarSchema, listarProveedorQuerySchema, precioReventaSchema } from "../validations/proveedor.validation";

// Catalogo del mayorista Elit para el admin: verlo, elegir que vender y a que precio.
// Todas estas rutas pasan por requireAuth + requireAdmin (ver routes/index.ts).

const include = {
  producto: { include: { componentePC: { select: { tipoComponente: { select: { nombre: true } } } } } },
} satisfies Prisma.ProductoProveedorInclude;
type Fila = Prisma.ProductoProveedorGetPayload<{ include: typeof include }>;

const redondear = (n: number) => Math.round(n * 100) / 100;

// "Discos Rígidos" y "disco rigido" se toman como iguales
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((p) => p.replace(/(es|s)$/, ""))
    .join(" ");

// Categoria de la tienda que se propone para cada producto: la que uso el admin la ultima vez con esa
// subcategoria de Elit o, si nunca publico ninguno, la que se llama parecido.
async function sugeridorDeCategorias() {
  const [categorias, publicados] = await Promise.all([
    prisma.categoria.findMany(),
    prisma.productoProveedor.findMany({
      where: { idProducto: { not: null } },
      select: { categoria: true, subCategoria: true, producto: { select: { idCategoria: true } } },
      orderBy: { idProducto: "asc" },
    }),
  ]);
  const clave = (p: { categoria: string; subCategoria: string }) => `${p.categoria}|${p.subCategoria}`;
  const usadas = new Map(publicados.map((p) => [clave(p), p.producto!.idCategoria]));
  const nombres = categorias.map((c) => ({ id: c.idCategoria, nombre: normalizar(c.nombre) }));

  return (p: { categoria: string; subCategoria: string }): number | null => {
    const usada = usadas.get(clave(p));
    if (usada !== undefined) return usada;
    for (const nombre of [normalizar(p.subCategoria), normalizar(p.categoria)]) {
      if (!nombre) continue;
      const parecida =
        nombres.find((c) => c.nombre === nombre) ??
        nombres.find((c) => ` ${nombre} `.includes(` ${c.nombre} `) || ` ${c.nombre} `.includes(` ${nombre} `));
      if (parecida) return parecida.id;
    }
    return null;
  };
}

// Lo que hace falta para armar la respuesta de cada producto (se consulta una vez por pedido)
async function crearContexto() {
  const [cotizacion, categoriaSugerida, catalogo, tipicos] = await Promise.all([
    valorDolar(),
    sugeridorDeCategorias(),
    cargarCatalogoIA(),
    consumosTipicos(),
  ]);
  return { cotizacion, categoriaSugerida, componente: (p: Fila) => componenteDeElit(p, catalogo, tipicos) };
}

function mapear(p: Fila, contexto: Awaited<ReturnType<typeof crearContexto>>): ProductoProveedorAdmin {
  const neto = costoNeto(p);
  const aPesos = p.moneda === "USD" ? contexto.cotizacion : 1;
  const costoNetoArs = aPesos === null ? null : redondear(neto * aPesos);

  let publicado: ProductoProveedorAdmin["publicado"] = null;
  if (p.producto) {
    const precios = preciosProducto(p.producto); // con la oferta vigente, si tiene
    publicado = {
      idProducto: p.producto.idProducto,
      activo: p.producto.activo,
      componente: p.producto.componentePC?.tipoComponente.nombre ?? null,
      stock: p.producto.stock,
      modo: p.modoPrecio === "MARGEN" ? "MARGEN" : "FIJO",
      margen: p.margen === null ? null : Number(p.margen),
      moneda: p.producto.monedaBase === "USD" ? "USD" : "ARS",
      precioCargado: conIva(
        p.producto.monedaBase === "USD" ? p.producto.precioUsd! : p.producto.precio,
        p.producto.ivaIncluido,
        p.producto.alicuotaIva,
      ).final,
      precioFinal: precios.final,
      ganancia: costoNetoArs === null ? null : redondear(precios.neto - costoNetoArs),
    };
  }

  return {
    id: p.idElit,
    codigo: p.codigoAlfa,
    sku: p.codigoProducto,
    nombre: p.nombre,
    marca: p.marca,
    categoria: p.categoria,
    subCategoria: p.subCategoria,
    imagenUrl: p.imagenUrl,
    link: p.link,
    descripcion: p.descripcion,
    componente: contexto.componente(p),
    moneda: p.moneda === "USD" ? "USD" : "ARS",
    costoNeto: Math.round(neto * 10_000) / 10_000, // 4 decimales: el FE calcula con esto la vista previa del precio
    costoNetoArs,
    alicuotaIva: Number(p.alicuotaIva),
    stock: p.stock,
    disponible: p.disponible,
    publicable: p.disponible && Number(p.costo) > 0 && ivaSoportado(p.alicuotaIva),
    idCategoriaSugerida: contexto.categoriaSugerida(p),
    publicado,
  };
}

async function valorDolar() {
  const c = await prisma.cotizacion.findUnique({ where: { id: 1 } });
  return c ? Number(c.valor) : null;
}

async function responderUno(idElit: number) {
  const [fila, contexto] = await Promise.all([
    prisma.productoProveedor.findUniqueOrThrow({ where: { idElit }, include }),
    crearContexto(),
  ]);
  return mapear(fila, contexto);
}

// GET /api/admin/proveedor/estado
export async function obtenerEstado(_req: Request, res: Response) {
  res.json(await estadoProveedor());
}

// POST /api/admin/proveedor/sincronizar
// Puede tardar mas de un minuto: responde enseguida y el FE consulta el estado hasta que termina.
export async function sincronizar(_req: Request, res: Response) {
  if (!elitConfigurado()) {
    throw new AppError(409, "Falta configurar ELIT_USER_ID y ELIT_TOKEN en el .env del backend.");
  }
  void sincronizarProveedor();
  res.status(202).json(await estadoProveedor());
}

// GET /api/admin/proveedor/filtros
export async function listarFiltros(_req: Request, res: Response) {
  const where = { disponible: true };
  const [categorias, marcas] = await Promise.all([
    prisma.productoProveedor.findMany({ where, distinct: ["categoria"], select: { categoria: true }, orderBy: { categoria: "asc" } }),
    prisma.productoProveedor.findMany({ where, distinct: ["marca"], select: { marca: true }, orderBy: { marca: "asc" } }),
  ]);
  res.json({ categorias: categorias.map((c) => c.categoria).filter(Boolean), marcas: marcas.map((m) => m.marca) });
}

// GET /api/admin/proveedor/productos?q=&categoria=&marca=&estado=&conStock=&page=&limit=
export async function listarProductosProveedor(req: Request, res: Response<Paginado<ProductoProveedorAdmin>>) {
  const { page, limit, q, categoria, marca, estado, conStock } = listarProveedorQuerySchema.parse(req.query);

  const where: Prisma.ProductoProveedorWhereInput = {
    categoria,
    marca,
    stock: conStock ? { gt: 0 } : undefined,
    // Cada palabra tiene que aparecer en algun campo: "ryzen 5600" encuentra "AMD Ryzen 5 5600"
    AND: q?.split(/\s+/).map((palabra) => {
      const contiene = { contains: palabra, mode: "insensitive" as const };
      return { OR: [{ nombre: contiene }, { marca: contiene }, { codigoAlfa: contiene }, { codigoProducto: contiene }] };
    }),
    // Los que Elit dejo de vender solo interesan si estan en la tienda
    ...(estado === "publicados"
      ? { idProducto: { not: null } }
      : estado === "sin_publicar"
        ? { idProducto: null, disponible: true }
        : { OR: [{ disponible: true }, { idProducto: { not: null } }] }),
  };

  const [filas, total, contexto] = await Promise.all([
    prisma.productoProveedor.findMany({
      where,
      include,
      orderBy: [{ nombre: "asc" }, { idElit: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.productoProveedor.count({ where }),
    crearContexto(),
  ]);

  const totalPages = Math.ceil(total / limit);
  res.json({
    data: filas.map((f) => mapear(f, contexto)),
    paginacion: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
  });
}

const datosDeModo = (reventa: PrecioReventa) => ({
  modoPrecio: reventa.modo,
  margen: reventa.modo === "MARGEN" ? reventa.margen : null,
});

// Devuelve sinFoto: true si Elit tiene una foto pero no se pudo copiar (el producto se publica igual)
async function importarUno(
  idElit: number,
  idCategoria: number,
  componente: ProductoInput["componente"],
  reventa: PrecioReventa,
) {
  const p = await prisma.productoProveedor.findUnique({ where: { idElit } });
  if (!p || !p.disponible) throw new AppError(404, "Elit ya no tiene este producto");
  if (p.idProducto !== null) throw new AppError(409, "Este producto ya está en la tienda");
  if (!ivaSoportado(p.alicuotaIva)) throw new AppError(400, `La tienda no admite productos con IVA del ${Number(p.alicuotaIva)}%`);
  if (Number(p.costo) <= 0) throw new AppError(400, "Elit no informa el costo de este producto");
  const precio = await datosDePrecio(p, reventa);
  const imagenUrl = await copiarImagenDeElit(p.imagenUrl);

  const publicar = prisma.$transaction(async (tx) => {
    const marca =
      (await tx.marca.findFirst({ where: { nombre: { equals: p.marca, mode: "insensitive" } } })) ??
      (await tx.marca.create({ data: { nombre: p.marca } }));
    const creado = await tx.producto.create({
      data: {
        nombre: p.nombre,
        descripcion: p.descripcion || p.nombre,
        imagenUrl,
        stock: p.stock,
        nuevoIngreso: true,
        idCategoria,
        idMarca: marca.idMarca,
        ...precio,
      },
    });
    // idProducto null: si otro pedido lo publico recien, se deshace todo y no queda duplicado
    const { count } = await tx.productoProveedor.updateMany({
      where: { idElit, idProducto: null },
      data: { idProducto: creado.idProducto, stockAplicado: p.stock, ...datosDeModo(reventa) },
    });
    if (count === 0) throw new AppError(409, "Este producto ya está en la tienda");
    if (componente) await guardarComponente(tx, creado.idProducto, componente);
  });
  try {
    await publicar;
  } catch (error) {
    await borrarImagenLocal(imagenUrl); // no queda una foto suelta de un producto que no se publico
    throw error;
  }
  return { sinFoto: p.imagenUrl !== null && imagenUrl === null };
}

// POST /api/admin/proveedor/importar  { productos: [{ id, idCategoria, modo, margen | precio + moneda, componente? }] }
// Cada producto se publica por separado: si uno falla, los demas quedan publicados y se informa cual fallo.
export async function importarProductos(req: Request, res: Response) {
  const { productos } = importarSchema.parse(req.body);
  const ids = [...new Set(productos.map((p) => p.idCategoria))];
  if ((await prisma.categoria.count({ where: { idCategoria: { in: ids } } })) !== ids.length) {
    throw new AppError(400, "La categoría no existe");
  }

  const publicados: number[] = [];
  const sinFoto: number[] = []; // publicados, pero no se pudo copiar la foto
  const errores: { id: number; error: string }[] = [];
  for (const { id, idCategoria, componente, ...reventa } of productos) {
    try {
      const resultado = await importarUno(id, idCategoria, componente, reventa);
      publicados.push(id);
      if (resultado.sinFoto) sinFoto.push(id);
    } catch (e) {
      if (!(e instanceof AppError)) console.error(`No se pudo publicar el producto ${id} de Elit:`, e);
      errores.push({ id, error: e instanceof AppError ? e.message : "No se pudo publicar" });
    }
  }
  res.status(publicados.length > 0 ? 201 : 409).json({
    publicados,
    sinFoto,
    errores,
    ...(publicados.length === 0 && { error: errores[0].error }),
  });
}

// PATCH /api/admin/proveedor/productos/:id/precio  { modo, margen | precio + moneda }
export async function cambiarPrecio(req: Request, res: Response<ProductoProveedorAdmin>) {
  const { id } = idParamSchema.parse(req.params);
  const reventa = precioReventaSchema.parse(req.body);
  const p = await prisma.productoProveedor.findUnique({ where: { idElit: id } });
  if (!p?.idProducto) throw new AppError(404, "Este producto no está en la tienda");
  if (!ivaSoportado(p.alicuotaIva)) throw new AppError(400, `La tienda no admite productos con IVA del ${Number(p.alicuotaIva)}%`);

  const precio = await datosDePrecio(p, reventa);
  await prisma.$transaction([
    prisma.producto.update({ where: { idProducto: p.idProducto }, data: precio }),
    prisma.productoProveedor.update({ where: { idElit: id }, data: datosDeModo(reventa) }),
  ]);
  res.json(await responderUno(id));
}
