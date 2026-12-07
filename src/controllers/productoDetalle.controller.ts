import type { Request, Response } from "express";
import { preciosIva } from "../utils/producto.mapper";
import { prisma } from "../utils/prisma";
import { ProductoDetalle } from "../utils/catalogo.types";

// Solo los atributos numericos se comparan; cualquier otro valor guardado se ignora
const mejorValorDe = (numerico: boolean, valor: string | null) =>
  numerico && (valor === "MAYOR" || valor === "MENOR") ? valor : null;

export const obtenerProductoPorId = async (
  req: Request<{ id: string }, unknown, unknown, { lang?: string }>,
  res: Response<ProductoDetalle | { error: string }>,
): Promise<void> => {
  const idProducto = Number(req.params.id);

  const codigoIdioma = (req.query.lang || "es").toLowerCase();

  //Por si le pinta andar de gracioso al id

  if (isNaN(idProducto) || idProducto <= 0) {
    res.status(400).json({ error: "Id no valida" });
    return;
  }

  const producto = await prisma.producto.findUnique({
    where: { idProducto },
    include: {
      categoria: true,
      marca: true,
      traducciones: {
        where: {
          idioma: {
            codigo: codigoIdioma,
            activo: true,
          },
        },
      },
      componentePC: {
        include: {
          tipoComponente: true,
          valoresAtributo: {
            include: {
              atributo: true,
            },
            // Mismo orden en que estan definidos los atributos del tipo
            orderBy: { idAtributo: "asc" },
          },
        },
      },
    },
  });

  // Un producto desactivado no se muestra en el catalogo publico
  if (!producto || !producto.activo) {
    res.status(404).json({ error: "Producto no encontrado" });
    return;
  }

  const traduccion = producto.traducciones[0];

  const base = {
    id: producto.idProducto,
    nombre: traduccion ? traduccion.nombreTraducido : producto.nombre,
    descripcion: traduccion
      ? traduccion.descripcionTraducida
      : (producto.descripcion ?? ""),
    marca: producto.marca.nombre,
    ...preciosIva(producto),
    stock: producto.stock,
    imagenUrl: producto.imagenUrl,
    nuevoIngreso: producto.nuevoIngreso,
    disponible: producto.stock > 0,
    categoria: {
      id: producto.categoria.idCategoria,
      nombre:
        codigoIdioma === "en" && producto.categoria.nombreEN
          ? producto.categoria.nombreEN
          : producto.categoria.nombre,
      nombreEN: producto.categoria.nombreEN ?? null,
    },
  };
  if (producto.componentePC) {
    res.json({
      ...base,
      esComponentePC: true,
      tipoComponente:
        codigoIdioma === "en" && producto.componentePC.tipoComponente.nombreEN
          ? producto.componentePC.tipoComponente.nombreEN
          : producto.componentePC.tipoComponente.nombre,
      wattsRequeridos: producto.componentePC.wattsRequeridos,
      atributos: producto.componentePC.valoresAtributo.map((va) => ({
        nombre:
          codigoIdioma === "en" && va.atributo.nombreEN
            ? va.atributo.nombreEN
            : va.atributo.nombre,
        valor: va.valor,
        unidad: va.atributo.unidad,
        numerico: va.atributo.numerico,
        mejorValor: mejorValorDe(va.atributo.numerico, va.atributo.mejorValor),
      })),
    });
    return;
  }
  res.json({
    ...base,
    esComponentePC: false,
    tipoComponente: null,
    wattsRequeridos: null,
    atributos: [],
  });
};
