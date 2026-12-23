import { usdAPesos } from "../utils/cotizacion";
import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../utils/prisma";
import { AppError } from "../utils/AppError";
import type { Paginado, ProductoAdmin } from "../utils/catalogo.types";
import { RUTA_PUBLICA_IMAGENES, borrarImagenLocal } from "../middlewares/subirImagen";
import { notificarPresetsAfectados } from "../utils/notificaciones";
import { ofertaVigente, preciosProducto } from "../utils/iva";
import {
  destacadoSchema,
  nuevoIngresoSchema,
  estadoSchema,
  ofertaSchema,
  idParamSchema,
  listarAdminQuerySchema,
  productoParcialSchema,
  productoSchema,
  type ProductoParcialInput,
} from "../validations/adminProductos.validation";

// Todas estas rutas pasan por requireAuth + requireAdmin (ver routes/index.ts).

const CODIGO_INGLES = "en";

const includeAdmin = {
  categoria: true,
  marca: true,
  proveedor: { select: { codigoAlfa: true, link: true } },
  componentePC: {
    include: {
      tipoComponente: { select: { nombre: true } },
      valoresAtributo: { select: { idAtributo: true, valor: true }, orderBy: { idAtributo: "asc" } },
    },
  },
  traducciones: {
    where: { idioma: { codigo: CODIGO_INGLES } },
    select: { nombreTraducido: true, descripcionTraducida: true },
    take: 1,
  },
} satisfies Prisma.ProductoInclude;

type ProductoConAdmin = Prisma.ProductoGetPayload<{ include: typeof includeAdmin }>;

// Cuantos productos se pueden destacar a la vez (es lo que entra prolijo en el inicio)
export const MAX_DESTACADOS = 10;

function mapearOferta(p: ProductoConAdmin): ProductoAdmin["oferta"] {
  if (!p.ofertaTipo || p.ofertaValor === null) return null;
  // Sin las fechas, para mostrar cuanto quedaria aunque todavia no empiece o ya haya vencido
  const conOferta = preciosProducto({ ...p, ofertaInicio: null, ofertaFin: null });
  return {
    tipo: p.ofertaTipo === "PRECIO_FINAL" ? "PRECIO_FINAL" : "PORCENTAJE",
    valor: p.ofertaValor.toNumber(),
    inicio: p.ofertaInicio?.toISOString() ?? null,
    fin: p.ofertaFin?.toISOString() ?? null,
    vigente: ofertaVigente(p) && conOferta.sinOferta !== null,
    precioFinalConOferta: conOferta.sinOferta ? conOferta.final : null,
    precioFinalNormal: conOferta.sinOferta?.final ?? conOferta.final,
  };
}

function mapearAdmin(p: ProductoConAdmin): ProductoAdmin {
  const traduccion = p.traducciones[0];
  return {
    id: p.idProducto,
    nombre: p.nombre,
    descripcion: p.descripcion,
    marca: { id: p.marca.idMarca, nombre: p.marca.nombre },
    precio: p.precio.toNumber(),
    monedaBase: p.monedaBase === "USD" ? "USD" : "ARS",
    precioUsd: p.precioUsd ? p.precioUsd.toNumber() : null,
    ivaIncluido: p.ivaIncluido,
    alicuotaIva: p.alicuotaIva.toNumber(),
    stock: p.stock,
    imagenUrl: p.imagenUrl,
    activo: p.activo,
    destacado: p.destacado,
    nuevoIngreso: p.nuevoIngreso,
    oferta: mapearOferta(p),
    categoria: { id: p.categoria.idCategoria, nombre: p.categoria.nombre },
    proveedor: p.proveedor ? { codigo: p.proveedor.codigoAlfa, link: p.proveedor.link } : null,
    traduccionEn: traduccion
      ? { nombre: traduccion.nombreTraducido, descripcion: traduccion.descripcionTraducida }
      : null,
    componente: p.componentePC
      ? {
          idTipoComponente: p.componentePC.idTipoComponente,
          tipo: p.componentePC.tipoComponente.nombre,
          wattsRequeridos: p.componentePC.wattsRequeridos,
          atributos: p.componentePC.valoresAtributo,
        }
      : null,
  };
}

async function buscarProducto(idProducto: number) {
  const producto = await prisma.producto.findUnique({ where: { idProducto }, include: includeAdmin });
  if (!producto) throw new AppError(404, "Producto no encontrado");
  return producto;
}

async function validarCategoriaYMarca(idCategoria: number | undefined, idMarca: number | undefined) {
  if (idCategoria !== undefined && !(await prisma.categoria.findUnique({ where: { idCategoria } }))) {
    throw new AppError(400, "La categoría no existe");
  }
  if (idMarca !== undefined && !(await prisma.marca.findUnique({ where: { idMarca } }))) {
    throw new AppError(400, "La marca no existe");
  }
}

// Crea, reemplaza o borra (null) la traduccion al ingles. undefined = no se toca.
async function guardarTraduccionEn(
  tx: Prisma.TransactionClient,
  idProducto: number,
  traduccion: ProductoParcialInput["traduccionEn"],
) {
  if (traduccion === undefined) return;
  const idioma = await tx.idioma.findUnique({ where: { codigo: CODIGO_INGLES } });
  if (!idioma) {
    if (traduccion === null) return;
    throw new AppError(400, "El idioma inglés no está configurado");
  }
  const id = { idProducto, idIdioma: idioma.idIdioma };

  if (traduccion === null) {
    await tx.traduccionProducto.deleteMany({ where: id });
    return;
  }
  const datos = { nombreTraducido: traduccion.nombre, descripcionTraducida: traduccion.descripcion };
  await tx.traduccionProducto.upsert({
    where: { idProducto_idIdioma: id },
    create: { ...id, ...datos },
    update: datos,
  });
}

// Crea, reemplaza o quita (null) los datos de componente de PC. undefined = no se toca.
export async function guardarComponente(
  tx: Prisma.TransactionClient,
  idProducto: number,
  componente: ProductoParcialInput["componente"],
) {
  if (componente === undefined) return;

  if (componente === null) {
    if (!(await tx.componentePC.findUnique({ where: { idProducto } }))) return;
    if ((await tx.componentePreset.count({ where: { idProducto } })) > 0) {
      throw new AppError(
        409,
        "No se puede quitar el tipo de componente porque el producto forma parte de PCs armadas por usuarios.",
      );
    }
    await tx.componentePC.delete({ where: { idProducto } }); // los valores se borran en cascada
    return;
  }

  const tipo = await tx.tipoComponente.findUnique({
    where: { idTipoComponente: componente.idTipoComponente },
    include: { atributos: true },
  });
  if (!tipo) throw new AppError(400, "El tipo de componente no existe");

  const definiciones = new Map(tipo.atributos.map((a) => [a.idAtributo, a]));
  const valores = componente.atributos.map(({ idAtributo, valor }) => {
    const atributo = definiciones.get(idAtributo);
    if (!atributo) {
      throw new AppError(400, `Hay atributos que no corresponden al tipo "${tipo.nombre}"`);
    }
    if (!atributo.numerico) return { idProducto, idAtributo, valor };
    const numero = Number(valor);
    if (!Number.isFinite(numero) || numero < 0) {
      throw new AppError(400, `"${atributo.nombre}" tiene que ser un número`);
    }
    return { idProducto, idAtributo, valor: String(numero) }; // "3.80" -> "3.8"
  });

  const datos = { idTipoComponente: tipo.idTipoComponente, wattsRequeridos: componente.wattsRequeridos };
  await tx.componentePC.upsert({ where: { idProducto }, create: { idProducto, ...datos }, update: datos });
  // Los valores se reemplazan completos: si cambio el tipo, no quedan atributos del tipo anterior
  await tx.valorAtributo.deleteMany({ where: { idProducto } });
  if (valores.length > 0) await tx.valorAtributo.createMany({ data: valores });
}

// Borra la imagen del disco solo si ningun otro producto la sigue usando.
async function liberarImagen(url: string | null) {
  if (!url) return;
  const enUso =
    (await prisma.producto.count({ where: { imagenUrl: url } })) +
    (await prisma.slideCarrusel.count({ where: { imagenUrl: url } }));
  if (enUso === 0) await borrarImagenLocal(url);
}

// "precio" viene en la moneda elegida, que pasa a ser la moneda base del producto (queda fijo en ella).
// En USD se calcula el precio en pesos con la cotizacion.
async function resolverPrecio(precio: number, moneda: "ARS" | "USD") {
  return moneda === "USD"
    ? { precio: await usdAPesos(precio), precioUsd: precio, monedaBase: "USD" }
    : { precio, precioUsd: null, monedaBase: "ARS" };
}

// GET /api/admin/productos?q=&estado=todos|activos|inactivos&categoria=&page=&limit=
// A diferencia del catalogo publico, incluye los productos inactivos.
export async function listarProductosAdmin(req: Request, res: Response<Paginado<ProductoAdmin>>) {
  const { page, limit, q, categoria, estado, filtro } = listarAdminQuerySchema.parse(req.query);

  const where: Prisma.ProductoWhereInput = {
    OR: q
      ? [
          { nombre: { contains: q, mode: "insensitive" } },
          { marca: { nombre: { contains: q, mode: "insensitive" } } },
        ]
      : undefined,
    idCategoria: categoria,
    activo: estado === "todos" ? undefined : estado === "activos",
    destacado: filtro === "destacados" ? true : undefined,
    ofertaTipo: filtro === "ofertas" ? { not: null } : undefined,
    proveedor: filtro === "elit" ? { isNot: null } : undefined,
  };

  const [productos, total] = await prisma.$transaction([
    prisma.producto.findMany({
      where,
      include: includeAdmin,
      orderBy: { idProducto: "desc" }, // los recien creados primero
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.producto.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);
  res.json({
    data: productos.map(mapearAdmin),
    paginacion: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
  });
}

// GET /api/admin/productos/:id
export async function obtenerProductoAdmin(req: Request, res: Response<ProductoAdmin>) {
  const { id } = idParamSchema.parse(req.params);
  res.json(mapearAdmin(await buscarProducto(id)));
}

// POST /api/admin/productos
export async function crearProducto(req: Request, res: Response<ProductoAdmin>) {
  const { traduccionEn, componente, moneda, nuevoIngreso, ...resto } = productoSchema.parse(req.body);
  // Los productos nuevos arrancan como "nuevo ingreso" (el admin lo puede apagar)
  const datos = { ...resto, nuevoIngreso: nuevoIngreso ?? true, ...(await resolverPrecio(resto.precio, moneda)) };
  await validarCategoriaYMarca(datos.idCategoria, datos.idMarca);

  const { idProducto } = await prisma.$transaction(async (tx) => {
    const creado = await tx.producto.create({ data: datos });
    await guardarTraduccionEn(tx, creado.idProducto, traduccionEn);
    await guardarComponente(tx, creado.idProducto, componente);
    return creado;
  });

  res.status(201).json(mapearAdmin(await buscarProducto(idProducto)));
}

// PUT /api/admin/productos/:id   -> se mandan todos los campos
// PATCH /api/admin/productos/:id -> solo los campos que cambian
export async function actualizarProducto(req: Request, res: Response<ProductoAdmin>) {
  const { id } = idParamSchema.parse(req.params);
  const schema = req.method === "PUT" ? productoSchema : productoParcialSchema;
  const { traduccionEn, componente, moneda, ...resto } = schema.parse(req.body);
  // Al cambiar el precio se define de nuevo su moneda; si solo se cambia la moneda se ignora
  const datos = resto.precio === undefined ? resto : { ...resto, ...(await resolverPrecio(resto.precio, moneda ?? "ARS")) };
  const anterior = await buscarProducto(id);
  await validarCategoriaYMarca(datos.idCategoria, datos.idMarca);

  // Si es un producto del proveedor con precio por margen y el admin le cambia el precio a mano, ese precio
  // queda fijo: si no, la proxima sincronizacion lo pisaria (ver src/utils/proveedor.ts)
  const cambioPrecio =
    (resto.precio !== undefined &&
      ((moneda ?? "ARS") !== anterior.monedaBase ||
        resto.precio !== Number(anterior.monedaBase === "USD" ? anterior.precioUsd : anterior.precio))) ||
    (resto.ivaIncluido !== undefined && resto.ivaIncluido !== anterior.ivaIncluido) ||
    (resto.alicuotaIva !== undefined && resto.alicuotaIva !== Number(anterior.alicuotaIva));

  await prisma.$transaction(async (tx) => {
    if (cambioPrecio) {
      await tx.productoProveedor.updateMany({
        where: { idProducto: id, modoPrecio: "MARGEN" },
        data: { modoPrecio: "FIJO", margen: null },
      });
    }
    await tx.producto.update({ where: { idProducto: id }, data: datos });
    await guardarTraduccionEn(tx, id, traduccionEn);
    await guardarComponente(tx, id, componente);
  });

  if (datos.imagenUrl !== undefined && datos.imagenUrl !== anterior.imagenUrl) {
    await liberarImagen(anterior.imagenUrl);
  }

  // Aviso a los armados que lo tienen, solo cuando cambia (se queda sin stock o se desactiva)
  const actual = await buscarProducto(id);
  if (anterior.activo && !actual.activo) await notificarPresetsAfectados([id], "BAJA");
  else if (actual.activo && anterior.stock > 0 && actual.stock <= 0) await notificarPresetsAfectados([id], "SIN_STOCK");

  res.json(mapearAdmin(actual));
}

const mensajeConVentas = (nombre: string) =>
  `No se puede eliminar "${nombre}" porque tiene ventas asociadas. ` +
  "Desactivalo para que deje de aparecer en el catálogo sin perder el historial de ventas.";

// DELETE /api/admin/productos/:id
// Solo se puede eliminar si nunca se vendio. Si tiene ventas -> 409 y hay que desactivarlo.
export async function eliminarProducto(req: Request, res: Response) {
  const { id } = idParamSchema.parse(req.params);
  const producto = await buscarProducto(id);

  const ventas = await prisma.detalleVenta.count({ where: { idProducto: id } });
  if (ventas > 0) throw new AppError(409, mensajeConVentas(producto.nombre));

  const presets = await prisma.componentePreset.count({ where: { idProducto: id } });
  if (presets > 0) {
    throw new AppError(
      409,
      `No se puede eliminar "${producto.nombre}" porque forma parte de PCs armadas por usuarios. ` +
        "Desactivalo para que deje de aparecer en el catálogo.",
    );
  }

  const recomendados = await prisma.componenteArmadoRecomendado.count({ where: { idProducto: id } });
  if (recomendados > 0) {
    throw new AppError(
      409,
      `No se puede eliminar "${producto.nombre}" porque forma parte de armados recomendados. ` +
        "Desactivalo (el armado va a avisar que hay que reemplazarlo) o sacalo de esos armados.",
    );
  }

  try {
    // Los carritos no son historial: se quita el producto de los carritos y se borra.
    // Traducciones, favoritos y datos de componente se borran en cascada.
    await prisma.$transaction([
      prisma.itemCarrito.deleteMany({ where: { idProducto: id } }),
      prisma.producto.delete({ where: { idProducto: id } }),
    ]);
  } catch (e) {
    // Una venta registrada justo entre el chequeo y el borrado: la FK lo impide.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2003") {
      throw new AppError(409, mensajeConVentas(producto.nombre));
    }
    throw e;
  }

  await liberarImagen(producto.imagenUrl);
  res.status(204).end();
}

// PATCH /api/admin/productos/:id/estado  { activo: boolean }
export async function cambiarEstadoProducto(req: Request, res: Response<ProductoAdmin>) {
  const { id } = idParamSchema.parse(req.params);
  const { activo } = estadoSchema.parse(req.body);
  const anterior = await buscarProducto(id);

  // Un producto inactivo no queda destacado (ocuparia un lugar sin mostrarse en el inicio)
  await prisma.producto.update({ where: { idProducto: id }, data: activo ? { activo } : { activo, destacado: false } });
  // Al desactivarlo, aviso a los usuarios que lo tienen en un armado guardado
  if (anterior.activo && !activo) await notificarPresetsAfectados([id], "BAJA");
  res.json(mapearAdmin(await buscarProducto(id)));
}

// PATCH /api/admin/productos/:id/destacado  { destacado: boolean }
// Hay un maximo de destacados (MAX_DESTACADOS): para sumar otro hay que quitar alguno.
export async function cambiarDestacado(req: Request, res: Response<ProductoAdmin>) {
  const { id } = idParamSchema.parse(req.params);
  const { destacado } = destacadoSchema.parse(req.body);
  const producto = await buscarProducto(id);

  if (destacado && !producto.destacado) {
    if (!producto.activo) throw new AppError(400, "No se puede destacar un producto inactivo");
    const cantidad = await prisma.producto.count({ where: { destacado: true } });
    if (cantidad >= MAX_DESTACADOS) {
      throw new AppError(409, `Ya hay ${MAX_DESTACADOS} productos destacados (el máximo). Quitá alguno para destacar este.`);
    }
  }
  await prisma.producto.update({ where: { idProducto: id }, data: { destacado } });
  res.json(mapearAdmin(await buscarProducto(id)));
}

// PATCH /api/admin/productos/:id/nuevo-ingreso  { nuevoIngreso: boolean }
export async function cambiarNuevoIngreso(req: Request, res: Response<ProductoAdmin>) {
  const { id } = idParamSchema.parse(req.params);
  const { nuevoIngreso } = nuevoIngresoSchema.parse(req.body);
  await buscarProducto(id); // 404 si no existe
  await prisma.producto.update({ where: { idProducto: id }, data: { nuevoIngreso } });
  res.json(mapearAdmin(await buscarProducto(id)));
}

// PUT /api/admin/productos/:id/oferta  { tipo, valor, inicio?, fin? }  (crea o reemplaza la oferta)
export async function guardarOferta(req: Request, res: Response<ProductoAdmin>) {
  const { id } = idParamSchema.parse(req.params);
  const { tipo, valor, inicio, fin } = ofertaSchema.parse(req.body);
  const producto = await buscarProducto(id);

  if (tipo === "PRECIO_FINAL") {
    const normal = preciosProducto({ ...producto, ofertaTipo: null }).final;
    if (valor >= normal) {
      throw new AppError(400, `El precio de oferta tiene que ser menor al precio normal ($${normal.toLocaleString("es-AR")} con IVA)`);
    }
  }
  await prisma.producto.update({
    where: { idProducto: id },
    data: { ofertaTipo: tipo, ofertaValor: valor, ofertaInicio: inicio, ofertaFin: fin },
  });
  res.json(mapearAdmin(await buscarProducto(id)));
}

// DELETE /api/admin/productos/:id/oferta
export async function quitarOferta(req: Request, res: Response<ProductoAdmin>) {
  const { id } = idParamSchema.parse(req.params);
  await buscarProducto(id);
  await prisma.producto.update({
    where: { idProducto: id },
    data: { ofertaTipo: null, ofertaValor: null, ofertaInicio: null, ofertaFin: null },
  });
  res.json(mapearAdmin(await buscarProducto(id)));
}

// POST /api/admin/productos/imagen  (multipart/form-data, campo "imagen")
// Guarda el archivo en uploads/imagenes (local, no depende de internet) y devuelve su ruta
// publica relativa (/uploads/imagenes/xxx.webp) para usarla como imagenUrl del producto.
// Es relativa para que funcione con cualquier host: el FE la pide al mismo origen y Vite la reenvia al BE.
export async function subirImagenProducto(req: Request, res: Response<{ url: string }>) {
  if (!req.file) throw new AppError(400, "No se envió ninguna imagen");
  res.status(201).json({ url: `${RUTA_PUBLICA_IMAGENES}${req.file.filename}` });
}
