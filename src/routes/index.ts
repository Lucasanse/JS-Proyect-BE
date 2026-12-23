import { Router } from "express";
import * as productos from "../controllers/productos.controller";
import * as productoDetalle from "../controllers/productoDetalle.controller";
import * as categorias from "../controllers/categorias.controller";
import * as carrito from "../controllers/carrito.controller";
import * as armador from "../controllers/armador.controller";
import * as armadosRecomendados from "../controllers/armadosRecomendados.controller";
import * as cotizacion from "../controllers/cotizacion.controller";
import * as idioma from "../controllers/idioma.controller";
import * as adminProductos from "../controllers/adminProductos.controller";
import * as adminProveedor from "../controllers/adminProveedor.controller";
import * as adminCatalogo from "../controllers/adminCatalogo.controller";
import * as analisisIA from "../controllers/analisisIA.controller";
import * as servicioTecnico from "../controllers/servicioTecnico.controller";
import * as adminServicioTecnico from "../controllers/adminServicioTecnico.controller";
import * as adminUsuarios from "../controllers/adminUsuarios.controller";
import * as adminServicios from "../controllers/adminServicios.controller";
import * as documentos from "../controllers/documentos.controller";
import * as carrusel from "../controllers/carrusel.controller";
import * as comparadorIA from "../controllers/comparadorIA.controller";
import { requireAdmin, requireAuth } from "../middlewares/auth";
import { subirFotosIA, subirImagen, subirImagenBanner } from "../middlewares/subirImagen";
import {
  crearOrdenCarrito,
  crearOrdenPorUnidad,
} from "../controllers/checkout.controller";
import { recibidorDeWebHookMP } from "../controllers/webhooks.controller";
import { obtenerHistorialCompras } from "../controllers/comprasEstados.controller";
import * as notificaciones from "../controllers/notificaciones.controller";
import {
  cambiarEstadoVentaAdmin,
  listarVentasAdmin,
  obtenerVentaPorIdAdmin,
} from "../controllers/adminPedidos.controller";
import {
  agregarFavorito,
  eliminarFavorito,
  obtenerFavoritosPorId,
} from "../controllers/favoritos.controller";

export const apiRouter = Router();

// Catalogo
apiRouter.get("/productos", productos.listarProductos);
apiRouter.get("/productos/destacados", productos.listarDestacados);
// Carrusel de imagenes del inicio (solo las activas)
apiRouter.get("/carrusel", carrusel.listarSlides);
apiRouter.get("/productoDetalle/:id", productoDetalle.obtenerProductoPorId);
apiRouter.get("/categorias", categorias.listarCategorias);
apiRouter.get("/marcas", productos.listarMarcas);

// Comparador: comparacion de dos productos escrita por la IA (publico, se guarda por par de productos)
apiRouter.post("/comparador/ia", comparadorIA.compararConIA);

// Cotizacion del dolar (informativa, publica)
apiRouter.get("/cotizacion", cotizacion.obtenerCotizacionActual);

// Idioma del usuario (requiere sesion iniciada)
apiRouter.get("/usuario/idioma", requireAuth, idioma.obtenerIdiomaUsuario);
apiRouter.patch("/usuario/idioma", requireAuth, idioma.actualizarIdiomaUsuario);

// Carrito (requiere sesion iniciada)
apiRouter.get("/carrito", requireAuth, carrito.obtenerCarrito);
apiRouter.post("/carrito/items", requireAuth, carrito.agregarItem);
apiRouter.patch(
  "/carrito/items/:idProducto",
  requireAuth,
  carrito.modificarCantidad,
);
apiRouter.delete("/carrito/items/:idProducto", requireAuth, carrito.quitarItem);
apiRouter.delete(
  "/carrito/servicios/:idServicio",
  requireAuth,
  carrito.quitarServicio,
);
apiRouter.delete("/carrito", requireAuth, carrito.vaciarCarrito);

// Armador de PC: elegir y validar es publico; agregar al carrito y guardar requieren sesion
apiRouter.post("/armador/compatibles", armador.listarCompatibles);
apiRouter.post("/armador/validar", armador.validarArmado);
apiRouter.post("/armador/fuente-sugerida", armador.sugerirFuente);
apiRouter.get("/armador/servicios", armador.listarServicios);
// Armados recomendados de la guia (publico: solo los visibles)
apiRouter.get("/armador/recomendados", armadosRecomendados.listarRecomendados);
apiRouter.post("/armador/carrito", requireAuth, armador.agregarArmadoAlCarrito);
apiRouter.get("/armador/presets", requireAuth, armador.listarPresets);
apiRouter.post("/armador/presets", requireAuth, armador.guardarPreset);
apiRouter.delete("/armador/presets/:id", requireAuth, armador.eliminarPreset);

// Servicio tecnico del cliente (requiere sesion iniciada; cada uno ve solo las suyas)
// Precios de servicio tecnico (publico): se abonan en el local, no por Mercado Pago
apiRouter.get(
  "/servicio-tecnico/precios",
  servicioTecnico.listarPreciosServicioTecnico,
);
apiRouter.post(
  "/servicio-tecnico",
  requireAuth,
  servicioTecnico.crearSolicitud,
);
apiRouter.get(
  "/servicio-tecnico",
  requireAuth,
  servicioTecnico.listarMisSolicitudes,
);
apiRouter.get(
  "/servicio-tecnico/:id",
  requireAuth,
  servicioTecnico.obtenerMiSolicitud,
);

// Fotos desde el celular (QR del formulario de productos). Sin sesion: el token hace de permiso.
apiRouter.get("/captura/:token", analisisIA.infoCaptura);
apiRouter.post(
  "/captura/:token/fotos",
  subirFotosIA,
  analisisIA.subirFotosCaptura,
);

//Compra
//Agregar el auth cuando se termine con las pruebas.
apiRouter.post("/checkout/carrito", requireAuth, crearOrdenCarrito);
apiRouter.post("/checkout/unidad", requireAuth, crearOrdenPorUnidad);
// Cada usuario ve solo sus compras (un admin puede ver las de cualquiera)
apiRouter.get("/compras/:idUsuario", requireAuth, obtenerHistorialCompras);

apiRouter.post("/webhooks/mercadopago", recibidorDeWebHookMP);

// Presupuestos y facturas en PDF (cada usuario solo accede a los suyos)
apiRouter.post("/quotes", requireAuth, documentos.generarPresupuesto);
apiRouter.get("/quotes", requireAuth, documentos.listarPresupuestos);
apiRouter.get(
  "/quotes/:id/download",
  requireAuth,
  documentos.descargarPresupuesto,
);
apiRouter.get("/orders/:id/invoice", requireAuth, documentos.descargarFactura);

// Notificaciones (cada usuario solo ve y modifica las suyas)
apiRouter.get("/notifications", requireAuth, notificaciones.listarNotificaciones);
apiRouter.get("/notifications/unread-count", requireAuth, notificaciones.contarNotificacionesNoLeidas);
// Tiempo real por SSE (EventSource con cookies de sesion)
apiRouter.get("/notifications/stream", requireAuth, notificaciones.streamNotificaciones);
apiRouter.patch("/notifications/read-all", requireAuth, notificaciones.marcarTodasComoLeidas);
apiRouter.patch("/notifications/:id/read", requireAuth, notificaciones.marcarComoLeida);

//Favoritos

//apiRouter.get("/notificaciones/:idUsuario", requireAuth, obtenerNotificaciones);
apiRouter.get("/favoritos/:idUsuario", requireAuth, obtenerFavoritosPorId);
apiRouter.post(
  "/favoritos/:idUsuario/:idProducto",
  requireAuth,
  agregarFavorito,
);
apiRouter.delete(
  "/favoritos/:idUsuario/:idProducto",
  requireAuth,
  eliminarFavorito,
);

// Administracion (solo rol ADMIN: sin sesion -> 401, otro rol -> 403)
const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

adminRouter.get("/productos", adminProductos.listarProductosAdmin);
adminRouter.post("/productos", adminProductos.crearProducto);
adminRouter.post(
  "/productos/imagen",
  subirImagen,
  adminProductos.subirImagenProducto,
);
adminRouter.post(
  "/productos/analizar",
  subirFotosIA,
  analisisIA.analizarFotosProducto,
);
// Ficha tecnica de un componente con IA, a partir del nombre y la descripcion (sin fotos)
adminRouter.post("/productos/componente-ia", analisisIA.sugerirComponente);
adminRouter.get("/productos/:id", adminProductos.obtenerProductoAdmin);
adminRouter.put("/productos/:id", adminProductos.actualizarProducto);
adminRouter.patch("/productos/:id", adminProductos.actualizarProducto);
adminRouter.delete("/productos/:id", adminProductos.eliminarProducto);
adminRouter.patch(
  "/productos/:id/estado",
  adminProductos.cambiarEstadoProducto,
);
// Destacados del inicio y ofertas
adminRouter.patch("/productos/:id/destacado", adminProductos.cambiarDestacado);
adminRouter.patch("/productos/:id/nuevo-ingreso", adminProductos.cambiarNuevoIngreso);
adminRouter.put("/productos/:id/oferta", adminProductos.guardarOferta);
adminRouter.delete("/productos/:id/oferta", adminProductos.quitarOferta);

// Catalogo del mayorista Elit: elegir que vender y a que precio
adminRouter.get("/proveedor/estado", adminProveedor.obtenerEstado);
adminRouter.post("/proveedor/sincronizar", adminProveedor.sincronizar);
adminRouter.get("/proveedor/filtros", adminProveedor.listarFiltros);
adminRouter.get("/proveedor/productos", adminProveedor.listarProductosProveedor);
adminRouter.post("/proveedor/importar", adminProveedor.importarProductos);
adminRouter.patch("/proveedor/productos/:id/precio", adminProveedor.cambiarPrecio);

// Armados recomendados de la guia del armador (/armar-pc/guia)
adminRouter.get("/armados-recomendados", armadosRecomendados.listarRecomendadosAdmin);
adminRouter.post("/armados-recomendados", armadosRecomendados.crearRecomendado);
adminRouter.put("/armados-recomendados/orden", armadosRecomendados.ordenarRecomendados);
adminRouter.patch("/armados-recomendados/:id", armadosRecomendados.actualizarRecomendado);
adminRouter.delete("/armados-recomendados/:id", armadosRecomendados.eliminarRecomendado);

// Carrusel de imagenes del inicio
adminRouter.get("/carrusel", carrusel.listarSlidesAdmin);
adminRouter.post("/carrusel", carrusel.crearSlide);
adminRouter.post("/carrusel/imagen", subirImagenBanner, adminProductos.subirImagenProducto);
adminRouter.put("/carrusel/orden", carrusel.ordenarSlides);
adminRouter.patch("/carrusel/:id", carrusel.actualizarSlide);
adminRouter.delete("/carrusel/:id", carrusel.eliminarSlide);

//Estado compras
adminRouter.get("/ventas", listarVentasAdmin);
adminRouter.get("/ventas/:id", obtenerVentaPorIdAdmin);
adminRouter.patch("/ventas/:id/estado", cambiarEstadoVentaAdmin);

// Datos para el formulario de productos
adminRouter.get("/marcas", adminCatalogo.listarMarcasAdmin);
adminRouter.post("/marcas", adminCatalogo.crearMarca);
adminRouter.get("/tipos-componente", adminCatalogo.listarTiposComponente);

// Captura de fotos desde el celular (QR) para analizarlas con IA
adminRouter.post("/captura", analisisIA.crearCapturaFotos);
adminRouter.get("/captura/:token", analisisIA.estadoCaptura);
adminRouter.get("/captura/:token/fotos/:indice", analisisIA.fotoCaptura);
adminRouter.delete("/captura/:token", analisisIA.cancelarCaptura);

// Servicio tecnico: seguimiento, respuestas y cambios de estado
adminRouter.get("/servicio-tecnico", adminServicioTecnico.listarSolicitudes);
adminRouter.get("/servicio-tecnico/:id", adminServicioTecnico.obtenerSolicitud);
adminRouter.post(
  "/servicio-tecnico/:id/respuestas",
  adminServicioTecnico.responderSolicitud,
);
adminRouter.patch(
  "/servicio-tecnico/:id/estado",
  adminServicioTecnico.cambiarEstadoSolicitud,
);

// Servicios del armador (armado de PC, instalacion de Windows...): precio y activo
adminRouter.get("/servicios", adminServicios.listarServiciosAdmin);
adminRouter.post("/servicios/programas", adminServicios.crearPrograma);
adminRouter.patch("/servicios/:id", adminServicios.actualizarServicio);

// Usuarios: consulta y habilitacion de cuentas
adminRouter.get("/usuarios", adminUsuarios.listarUsuarios);
adminRouter.get("/usuarios/:id", adminUsuarios.obtenerUsuario);
adminRouter.patch("/usuarios/:id/habilitado", adminUsuarios.cambiarHabilitado);

// Novedades generales para todos los usuarios (o los indicados)
adminRouter.post("/notifications", notificaciones.enviarNovedad);

apiRouter.use("/admin", adminRouter);
