import type { Request, Response } from "express";
import { MercadoPagoConfig, Preference } from "mercadopago";
import { obtenerOCrearCarrito, detalleCarrito } from "./carrito.controller";
import { prisma } from "../utils/prisma";
import { AppError } from "../utils/AppError";
import { preciosProducto } from "../utils/iva";
import { refrescarAntesDePagar } from "../utils/proveedor";

// URL publica del BE (ngrok en desarrollo). Cada uno pone la suya en PUBLIC_BACKEND_URL del .env.
const URL_PUBLICA = (process.env.PUBLIC_BACKEND_URL || "https://agency-amino-angelic.ngrok-free.dev").replace(/\/$/, "");

const cliente = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN!,
});

// Controles justo antes de mandar al cliente a pagar. El FE distingue cada caso por el codigo.
function controlarStock(items: { cantidad: number; stock: number; activo: boolean }[]) {
  if (items.some((i) => !i.activo || i.cantidad > i.stock)) {
    throw new AppError(409, "Ya no hay stock suficiente. Revisá las cantidades.", "SIN_STOCK");
  }
}

// totalVisto: lo que el cliente tenia en pantalla al confirmar (opcional). Si el precio cambio mientras
// tanto, no se le cobra otro importe sin avisarle.
function controlarPrecio(total: number, totalVisto: unknown) {
  if (typeof totalVisto === "number" && Math.abs(total - totalVisto) > 0.01) {
    throw new AppError(409, "El precio se actualizó. Revisalo y volvé a confirmar.", "PRECIO_CAMBIO");
  }
}

export async function crearOrdenPorUnidad(req: Request, res: Response) {
  //Acá tambien hay que sacar el body
  const idUsuario = Number(req.usuario!.id);
  const idProducto = Number(req.body.producto!.idProducto);
  const cantidad = Number(req.body.cantidad) || 1;
  //CUIDADO ACA CUANDO IMPLEMENTOS LO DEL CAMBIO DEL LENGUAJE DEL PRODUCTO
  try {
    await refrescarAntesDePagar([idProducto]);
    const producto = await prisma.producto.findUnique({
      where: { idProducto: idProducto },
    });
    if (!producto) {
      return res.status(404).json({ error: "El producto no existe" });
    }
    const precioFinal = preciosProducto(producto).final; // con IVA
    controlarStock([{ cantidad, stock: producto.stock, activo: producto.activo }]);
    controlarPrecio(precioFinal * cantidad, req.body.totalVisto);

    const productoFormateadoParaMp = [
      {
        id: producto.idProducto.toString(),
        title: producto.nombre,
        quantity: cantidad,
        unit_price: precioFinal,
        currency_id: "ARS",
      },
    ];
    const preference = new Preference(cliente);
    const respuesta = await preference.create({
      body: {
        items: productoFormateadoParaMp,
        back_urls: {
          //Acá despues tendriamos que poner los links posta. Ahora en test dejemoslo asi pq MP no redirecciona a un localhost
          success: `${URL_PUBLICA}/checkout/exito`,
          failure: `${URL_PUBLICA}/checkout/error`,
          pending:
            `${URL_PUBLICA}/checkout/pendiente`,
        },
        auto_return: "approved",
        notification_url:
          `${URL_PUBLICA}/api/webhooks/mercadopago`,
        external_reference: `UNIDAD_${idUsuario}_${idProducto}_${cantidad}`,
        metadata: {
          tipoCompra: "unidad",
          idProducto: idProducto,
          cantidad: cantidad,
        },
      },
    });
    res.json({ urlPago: respuesta.init_point });
  } catch (error) {
    if (error instanceof AppError) throw error; // sin stock o cambio de precio: lo responde errorHandler
    console.error("Error al crear la preferencia en MP:", error);
    res.status(500).json({ error: "Ocurrió un error al procesar el pago" });
  }
}
export async function crearOrdenCarrito(req: Request, res: Response) {
  //Acá tambien cuando salgamos del entorno de pruebas hay que sacar ese req.body... Tendria que quedar solo req.usuario.id
  //Esto es pq para la prueba estamos sacando el auth que es lo que crear el objeto usuario :=0
  try {
    const idUsuario = Number(req.body.usuario!.id);
    const Idcarrito = await obtenerOCrearCarrito(idUsuario);
    const enCarrito = await prisma.itemCarrito.findMany({
      where: { idCarrito: Idcarrito.idCarrito, idProducto: { not: null } },
      select: { idProducto: true },
    });
    await refrescarAntesDePagar(enCarrito.map((i) => i.idProducto!));

    const conStock = await prisma.itemCarrito.findMany({
      where: { idCarrito: Idcarrito.idCarrito, idProducto: { not: null } },
      select: { cantidad: true, producto: { select: { stock: true, activo: true } } },
    });
    controlarStock(conStock.map((i) => ({ cantidad: i.cantidad, ...i.producto! })));
    const carrito = await detalleCarrito(Idcarrito.idCarrito);
    controlarPrecio(carrito.total, req.body.totalVisto);

    // Productos y servicios del armador (los servicios llevan el prefijo S para no confundir ids)
    const productos = carrito.items.map((item) => {
      const datos = item.tipo === "SERVICIO" ? item.servicio : item.producto;
      return {
        id: item.tipo === "SERVICIO" ? `S${datos.id}` : datos.id.toString(),
        title: datos.nombre,
        unit_price: datos.precioFinal, // con IVA
        quantity: item.cantidad,
        currency_id: "ARS",
      };
    });

    const preference = new Preference(cliente);
    const respuesta = await preference.create({
      body: {
        items: productos,
        back_urls: {
          //Acá despues tendriamos que poner los links posta. Ahora en test dejemoslo asi pq MP no redirecciona a un localhost
          success: `${URL_PUBLICA}/checkout/exito`,
          failure: `${URL_PUBLICA}/checkout/error`,
          pending:
            `${URL_PUBLICA}/checkout/pendiente`,
        },
        auto_return: "approved",
        notification_url:
          `${URL_PUBLICA}/api/webhooks/mercadopago`,
        external_reference: `CARRITO_${idUsuario}`,
      },
    });
    res.json({ urlPago: respuesta.init_point });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Error al crear la preferencia en MP:", error);
    res.status(500).json({ error: "Ocurrió un error al procesar el pago" });
  }
}
