// Datos de la demo: clientes, ventas, solicitudes de servicio tecnico, favoritos y notificaciones.
// Todo sale de un generador pseudoaleatorio con semilla fija: correr el seed de nuevo
// (con la base reseteada) da exactamente los mismos datos.
// Las fechas son relativas al dia en que se corre el seed (el ultimo año hasta hoy),
// asi los dashboards siempre muestran movimiento reciente.

import type { Prisma, Producto, Usuario } from "@prisma/client";
import { prisma } from "../../src/utils/prisma";
import { preciosProducto, preciosServicio } from "../../src/utils/iva";
import { codigosDeSolicitud, preciosDeSolicitud } from "../../src/utils/servicios";
import type { EstadoSolicitud } from "../../src/utils/servicioTecnico.estados";
import type { TipoEquipo, TipoServicio } from "../../src/utils/servicioTecnico.catalogo";

// ─── Aleatorio reproducible ───────────────────────────────────────────

function mulberry32(semilla: number) {
  let a = semilla;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const azar = mulberry32(20261202);
const entero = (min: number, max: number) => min + Math.floor(azar() * (max - min + 1));
const elegir = <T>(lista: readonly T[]): T => lista[Math.floor(azar() * lista.length)];
const probabilidad = (p: number) => azar() < p;
// Elige segun pesos: [[valor, peso], ...]
function ponderado<T>(opciones: readonly (readonly [T, number])[]): T {
  const total = opciones.reduce((acc, [, p]) => acc + p, 0);
  let r = azar() * total;
  for (const [valor, peso] of opciones) {
    r -= peso;
    if (r <= 0) return valor;
  }
  return opciones[opciones.length - 1][0];
}

const DIA = 24 * 60 * 60 * 1000;
const HORA = 60 * 60 * 1000;
const ahora = new Date();
const haceDias = (dias: number) => new Date(ahora.getTime() - dias * DIA);
// Una fecha dentro del horario del local (9 a 21 h) de hace "dias" dias
function fechaComercial(dias: number) {
  const d = haceDias(dias);
  d.setHours(entero(9, 20), entero(0, 59), entero(0, 59), 0);
  return d > ahora ? new Date(ahora.getTime() - entero(5, 120) * 60 * 1000) : d;
}
const despues = (fecha: Date, minHoras: number, maxHoras: number) => {
  const d = new Date(fecha.getTime() + (minHoras + azar() * (maxHoras - minHoras)) * HORA);
  return d > ahora ? new Date(ahora.getTime() - entero(1, 30) * 60 * 1000) : d;
};
const redondear = (n: number) => Math.round(n * 100) / 100;

// ─── Clientes ─────────────────────────────────────────────────────────
// Se suman a los 6 clientes de prueba que ya crea el seed: 30 clientes en total.

const CIUDADES = ["Allen", "General Roca", "Cipolletti", "Neuquén", "Fernández Oro", "Cinco Saltos", "Villa Regina", "Plottier"];
const CALLES = ["San Martín", "Belgrano", "Roca", "Mitre", "Sarmiento", "Tucumán", "Alem", "Rivadavia", "Av. Argentina", "Libertad", "9 de Julio", "Moreno", "Italia", "España", "Brown"];

const NOMBRES_CLIENTES: [nombre: string, correo: string, ingles?: boolean][] = [
  ["Sofía Martínez", "sofia.martinez@gmail.com"],
  ["Mateo López", "mateo.lopez@hotmail.com"],
  ["Valentina Romero", "valen.romero@gmail.com"],
  ["Santiago Díaz", "santi.diaz@outlook.com"],
  ["Camila Torres", "camitorres@yahoo.com.ar"],
  ["Benjamín Álvarez", "benja.alvarez@gmail.com"],
  ["Martina Ruiz", "martina.ruiz@gmail.com"],
  ["Thiago Sosa", "thiago.sosa@hotmail.com"],
  ["Emma Castro", "emma.castro@gmail.com", true],
  ["Joaquín Herrera", "joaco.herrera@gmail.com"],
  ["Catalina Medina", "cata.medina@outlook.com"],
  ["Lautaro Aguirre", "lautaro.aguirre@gmail.com"],
  ["Isabella Giménez", "isa.gimenez@gmail.com"],
  ["Facundo Molina", "facu.molina@hotmail.com"],
  ["Mía Silva", "mia.silva@gmail.com"],
  ["Tomás Rojas", "tomas.rojas@yahoo.com.ar"],
  ["Julieta Acosta", "juli.acosta@gmail.com"],
  ["Agustín Benítez", "agus.benitez@gmail.com"],
  ["Paula Vega", "paula.vega@outlook.com"],
  ["Nicolás Ortiz", "nico.ortiz@gmail.com"],
  ["Daniel Walker", "daniel.walker@gmail.com", true],
  ["Florencia Navarro", "flor.navarro@hotmail.com"],
  ["Ignacio Paz", "nacho.paz@gmail.com"],
  ["Rocío Domínguez", "rocio.dominguez@gmail.com"],
];

export type DatosUsuario = Omit<Prisma.UsuarioUncheckedCreateInput, "id">;

export function clientesDemo(idIdiomaEs: number, idIdiomaEn: number): DatosUsuario[] {
  return NOMBRES_CLIENTES.map(([nombreCompleto, correo, ingles]) => ({
    nombreCompleto,
    correo,
    rol: "CLIENTE",
    correoVerificado: true,
    idIdioma: ingles ? idIdiomaEn : idIdiomaEs,
    direccion: `${elegir(CALLES)} ${entero(10, 2500)}, ${elegir(CIUDADES)}`,
    telefono: `${elegir(["299", "298"])}${entero(4000000, 6999999)}`,
    // Registrados a lo largo de los ultimos 14 meses
    creadoEn: fechaComercial(entero(30, 420)),
  }));
}

// ─── Ventas ───────────────────────────────────────────────────────────

const ESTADOS_VENTA_FINALES = [["Retirado", 93], ["Cancelado", 7]] as const;

function estadoVenta(dias: number): string {
  if (dias > 10) return ponderado(ESTADOS_VENTA_FINALES);
  if (dias > 3)
    return ponderado([["Retirado", 55], ["Listo para entregar", 25], ["En preparacion", 12], ["Cancelado", 8]]);
  return ponderado([["Pagado", 50], ["En preparacion", 35], ["Listo para entregar", 15]]);
}

// Cantidad de ventas por dia: crece a lo largo del año y sube en noviembre/diciembre
function ventasDelDia(dias: number) {
  const fecha = haceDias(dias);
  const tendencia = 1 + ((365 - dias) / 365) * 1.2; // 1 hace un año -> 2.2 hoy
  const mes = fecha.getMonth();
  const estacional = mes === 10 || mes === 11 ? 1.4 : mes === 0 || mes === 1 ? 0.85 : 1;
  const finDeSemana = fecha.getDay() === 0 ? 0.3 : fecha.getDay() === 6 ? 0.8 : 1;
  const esperado = tendencia * estacional * finDeSemana;
  // Poisson simple
  let k = 0;
  let p = Math.exp(-esperado);
  let acumulado = p;
  const r = azar();
  while (r > acumulado && k < 8) {
    k++;
    p *= esperado / k;
    acumulado += p;
  }
  return k;
}

// Que tan seguido se compra cada categoria (los perifericos y los insumos rotan mas)
const PESO_CATEGORIA: Record<string, number> = {
  Insumos: 14, Mouse: 12, Teclados: 9, Auriculares: 9, Perifericos: 8, "Memorias RAM": 8, Almacenamiento: 9,
  Monitores: 7, "Placas de Video": 6, Procesadores: 5, Motherboards: 4, Fuentes: 4, Refrigeracion: 5,
  Gabinetes: 3, Conectividad: 5, Notebooks: 4, Computadoras: 3, "Sillas Gamer": 3, Accesorios: 5,
};

type ProductoCategoria = Producto & {
  categoria: { nombre: string };
  componentePC: { tipoComponente: { nombre: string }; valoresAtributo: { valor: string; atributo: { nombre: string } }[] } | null;
};
const atributo = (p: ProductoCategoria, nombre: string) =>
  p.componentePC?.valoresAtributo.find((v) => v.atributo.nombre === nombre)?.valor;

interface Linea {
  idProducto?: number;
  idServicio?: number;
  cantidad: number;
  precioUnitario: number;
  alicuotaIva: number;
}

const lineaProducto = (p: Producto, cantidad: number): Linea => {
  const { final, alicuotaIva } = preciosProducto(p);
  return { idProducto: p.idProducto, cantidad, precioUnitario: final, alicuotaIva };
};

export interface ResumenDemo {
  ventas: number;
  solicitudes: number;
  favoritos: number;
  notificaciones: number;
}

export async function cargarActividadDemo(admin: Usuario, prueba: Usuario): Promise<ResumenDemo> {
  const productos: ProductoCategoria[] = await prisma.producto.findMany({
    where: { activo: true },
    include: {
      categoria: { select: { nombre: true } },
      componentePC: {
        select: {
          tipoComponente: { select: { nombre: true } },
          valoresAtributo: { select: { valor: true, atributo: { select: { nombre: true } } } },
        },
      },
    },
    orderBy: { idProducto: "asc" },
  });
  const porCategoria = new Map<string, ProductoCategoria[]>();
  for (const p of productos) {
    const lista = porCategoria.get(p.categoria.nombre) ?? [];
    lista.push(p);
    porCategoria.set(p.categoria.nombre, lista);
  }
  const porTipo = (tipo: string) => productos.filter((p) => p.componentePC?.tipoComponente.nombre === tipo);
  const categorias = [...porCategoria.keys()].map((c) => [c, PESO_CATEGORIA[c] ?? 3] as const);

  const armado = await prisma.servicio.findUnique({ where: { codigo: "ARMADO_PC" } });
  const windows = await prisma.servicio.findUnique({ where: { codigo: "INSTALACION_WINDOWS" } });

  const clientes = await prisma.usuario.findMany({ where: { rol: "CLIENTE" }, orderBy: { id: "asc" } });
  // Algunos clientes compran mucho mas que otros; el usuario de prueba, bastante (para mostrar "Mis compras")
  const pesoCliente = new Map(clientes.map((c) => [c.id, c.id === prueba.id ? 3 : 0.5 + azar() * azar() * 4]));
  const clienteParaFecha = (fecha: Date) => {
    const posibles = clientes.filter((c) => c.creadoEn <= fecha);
    return ponderado((posibles.length ? posibles : clientes).map((c) => [c, pesoCliente.get(c.id)!] as const));
  };

  // Armado de PC completo (CPU + mother + RAM + GPU + fuente + gabinete) con el servicio de armado
  function lineasArmado(): Linea[] {
    // Mother del mismo socket que el CPU y RAM del tipo que usa el mother
    const cpu = elegir(porTipo("CPU"));
    const mothers = porTipo("Motherboard").filter((m) => atributo(m, "Socket") === atributo(cpu, "Socket"));
    const mother = mothers.length ? elegir(mothers) : elegir(porTipo("Motherboard"));
    const rams = porTipo("RAM").filter(
      (r) => atributo(r, "Tipo") === atributo(mother, "Tipo de RAM") && atributo(r, "Formato") !== "SO-DIMM",
    );
    const lineas = [cpu, mother, elegir(porTipo("GPU")), elegir(porTipo("Fuente")), elegir(porTipo("Gabinete")), elegir(porTipo("Almacenamiento"))].map(
      (p) => lineaProducto(p, 1),
    );
    lineas.push(lineaProducto(rams.length ? elegir(rams) : elegir(porTipo("RAM")), 1));
    if (armado) {
      const { final, alicuotaIva } = preciosServicio(armado);
      lineas.push({ idServicio: armado.idServicio, cantidad: 1, precioUnitario: final, alicuotaIva });
    }
    if (windows && probabilidad(0.5)) {
      const { final, alicuotaIva } = preciosServicio(windows);
      lineas.push({ idServicio: windows.idServicio, cantidad: 1, precioUnitario: final, alicuotaIva });
    }
    return lineas;
  }

  function lineasCompra(): Linea[] {
    if (probabilidad(0.06)) return lineasArmado();
    const cantidadLineas = ponderado([[1, 55], [2, 28], [3, 12], [4, 5]]);
    const usados = new Set<number>();
    const lineas: Linea[] = [];
    for (let i = 0; i < cantidadLineas; i++) {
      const lista = porCategoria.get(ponderado(categorias))!;
      const p = elegir(lista);
      if (usados.has(p.idProducto)) continue;
      usados.add(p.idProducto);
      const barato = Number(p.precio) < 30000;
      lineas.push(lineaProducto(p, barato ? ponderado([[1, 50], [2, 30], [3, 20]]) : probabilidad(0.1) ? 2 : 1));
    }
    return lineas;
  }

  // Ventas del ultimo año, de la mas vieja a la mas nueva
  const ventasCreadas: { idVenta: number; idUsuario: number; fecha: Date; estado: string; total: number }[] = [];
  let numeroPago = 1;
  for (let dias = 365; dias >= 0; dias--) {
    const cantidad = ventasDelDia(dias) + (dias <= 3 ? 2 : 0); // siempre hay compras de los ultimos dias
    for (let i = 0; i < cantidad; i++) {
      const fecha = fechaComercial(dias);
      const cliente = clienteParaFecha(fecha);
      const lineas = lineasCompra();
      if (lineas.length === 0) continue;
      const total = redondear(lineas.reduce((acc, l) => acc + l.precioUnitario * l.cantidad, 0));
      const estado = estadoVenta(dias);
      // Cotizacion del dolar del dia (informativa): sube de a poco a lo largo del año
      const cotizacion = redondear(1080 + (365 - dias) * 1.05 + azar() * 15);
      const venta = await prisma.venta.create({
        data: {
          idUsuario: cliente.id,
          fecha,
          total,
          estado,
          // Ids de pago ficticios (la demo no habla con Mercado Pago). Con id de pago, la factura
          // en PDF se genera sola la primera vez que se pide.
          idPagoMp: `DEMO-${String(numeroPago++).padStart(6, "0")}`,
          metodoPago: "MERCADO_PAGO",
          cotizacionUsd: cotizacion,
          cotizacionFecha: fecha,
          detalles: { create: lineas },
        },
      });
      ventasCreadas.push({ idVenta: venta.idVenta, idUsuario: cliente.id, fecha, estado, total });
    }
  }

  // ─── Solicitudes de servicio tecnico ───
  const solicitudes = await cargarSolicitudes(clientes, admin, prueba);

  // ─── Favoritos ───
  let favoritos = 0;
  for (const c of clientes) {
    const cuantos = c.id === prueba.id ? 8 : entero(0, 7);
    const elegidos = new Set<number>();
    for (let i = 0; i < cuantos; i++) elegidos.add(elegir(productos).idProducto);
    for (const idProducto of elegidos) {
      await prisma.favorito.create({ data: { idUsuario: c.id, idProducto, fechaAgregado: fechaComercial(entero(0, 120)) } });
      favoritos++;
    }
  }

  // ─── Notificaciones ───
  const notificaciones = await cargarNotificaciones(admin, ventasCreadas, solicitudes);

  return { ventas: ventasCreadas.length, solicitudes: solicitudes.length, favoritos, notificaciones };
}

// ─── Servicio tecnico ─────────────────────────────────────────────────

const PROBLEMAS: Record<TipoEquipo, string[]> = {
  PC_FIJA: [
    "La PC prende pero no da imagen. Los ventiladores giran y no hace ningún pitido.",
    "Se reinicia sola cuando juego, sobre todo con juegos pesados.",
    "No enciende. Ayer hubo un corte de luz y desde entonces no arranca.",
    "Hace mucho ruido el ventilador y se pone muy caliente.",
    "Aparece pantalla azul al iniciar Windows (CRITICAL_PROCESS_DIED).",
    "El puerto USB del frente dejó de funcionar y el lector de tarjetas tampoco anda.",
  ],
  NOTEBOOK: [
    "Se cayó café sobre el teclado y ahora varias teclas no funcionan.",
    "La batería dura 20 minutos y el cargador a veces no carga.",
    "La pantalla parpadea y tiene líneas verticales.",
    "La bisagra izquierda está rota y la tapa no cierra bien.",
    "Se calienta mucho y se apaga sola al rato de usarla.",
    "No reconoce el disco y queda en la pantalla del logo.",
  ],
  IMPRESORA: [
    "Imprime con rayas y los colores salen corridos.",
    "Se traba el papel en cada impresión.",
    "No la detecta la PC por WiFi después de cambiar el router.",
    "Muestra error de tinta aunque los tanques están llenos.",
  ],
};
const OTROS = [
  "Quiero que me revisen una PC usada que compré antes de pagarla.",
  "Necesito pasar los datos de mi notebook vieja a la nueva.",
  "Quiero agregar una placa de video y no sé si mi fuente alcanza.",
  "Necesito configurar el WiFi y una impresora en red en mi oficina.",
];
const COMENTARIOS = [
  "Anda muy lenta, tarda mucho en arrancar.",
  "La uso para trabajar, la necesito lo antes posible.",
  "Es la PC de mi hijo, la usa para el colegio y para jugar.",
  "Hace como dos años que no le hago mantenimiento.",
  null,
  null,
];
const DIAGNOSTICOS = [
  "Revisamos el equipo: la fuente está dañada y hay que reemplazarla. Te pasamos el presupuesto.",
  "El disco tiene sectores dañados. Recomendamos cambiarlo por un SSD y recuperar los datos.",
  "Tenía mucha tierra y la pasta térmica seca. Hacemos limpieza completa y cambio de pasta.",
  "El problema era un módulo de memoria defectuoso. Lo reemplazamos y quedó estable.",
  "El teclado no tiene arreglo: hay que reemplazarlo. Conseguimos el repuesto en 48 h.",
  "Era un problema de drivers y de Windows dañado. Hacemos reinstalación con backup.",
];
const RECHAZOS = [
  "Lamentablemente no conseguimos el repuesto para este modelo. No te cobramos la revisión.",
  "El costo de la reparación supera el valor del equipo, por eso no te recomendamos repararlo.",
  "El cliente no trajo el equipo en el plazo indicado y cerramos la solicitud.",
];

// Camino de estados hasta llegar al final elegido
function caminoHasta(final: EstadoSolicitud): EstadoSolicitud[] {
  const avance: EstadoSolicitud[] = ["PENDIENTE", "ESPERANDO_EQUIPO", "EN_REVISION", "EN_REPARACION", "RESUELTA", "CERRADA"];
  if (final === "RECHAZADA") {
    return probabilidad(0.5) ? ["PENDIENTE", "RECHAZADA"] : ["PENDIENTE", "ESPERANDO_EQUIPO", "EN_REVISION", "RECHAZADA"];
  }
  return avance.slice(0, avance.indexOf(final) + 1);
}

function estadoFinal(dias: number): EstadoSolicitud {
  if (dias > 30) return ponderado([["CERRADA", 70], ["RESUELTA", 15], ["RECHAZADA", 15]] as const);
  if (dias > 7)
    return ponderado([["RESUELTA", 30], ["CERRADA", 25], ["EN_REPARACION", 20], ["EN_REVISION", 10], ["ESPERANDO_EQUIPO", 5], ["RECHAZADA", 10]] as const);
  return ponderado([["PENDIENTE", 35], ["ESPERANDO_EQUIPO", 25], ["EN_REVISION", 25], ["EN_REPARACION", 15]] as const);
}

function mensajePara(estado: EstadoSolicitud, precio: number): string | null {
  switch (estado) {
    case "ESPERANDO_EQUIPO":
      return "¡Hola! Podés traer el equipo al local de lunes a viernes de 9 a 13 y de 16 a 20 hs. Traé el cargador si es una notebook.";
    case "EN_REVISION":
      return probabilidad(0.6) ? "Recibimos el equipo, ya lo estamos revisando. Te avisamos apenas tengamos el diagnóstico." : null;
    case "EN_REPARACION":
      return elegir(DIAGNOSTICOS);
    case "RESUELTA":
      return precio > 0
        ? `¡Listo! El equipo ya está para retirar. Total a abonar en el local: $${precio.toLocaleString("es-AR")}.`
        : "¡Listo! El equipo ya está para retirar. Te esperamos en el local.";
    case "RECHAZADA":
      return elegir(RECHAZOS);
    default:
      return null;
  }
}

export interface SolicitudCreada {
  idSolicitud: number;
  idUsuario: number;
  cliente: string;
  estado: EstadoSolicitud;
  fecha: Date;
  cambios: { estado: EstadoSolicitud; fecha: Date }[];
}

async function cargarSolicitudes(clientes: Usuario[], admin: Usuario, prueba: Usuario): Promise<SolicitudCreada[]> {
  const creadas: SolicitudCreada[] = [];
  const software = ["WIN10", "WIN11", "OFFICE", "WINRAR", "VLC"];
  // Una cada 2 o 3 dias a lo largo del año, mas seguido en los ultimos meses
  for (let dias = 365; dias >= 0; dias--) {
    // En las ultimas dos semanas, 1 o 2 por dia (asi hay solicitudes abiertas para mostrar)
    const cantidad = dias <= 14 ? (probabilidad(0.5) ? 2 : 1) : probabilidad(0.3 + ((365 - dias) / 365) * 0.35) ? 1 : 0;
    for (let n = 0; n < cantidad; n++) creadas.push(await crearSolicitud(dias));
  }
  return creadas;

  async function crearSolicitud(dias: number): Promise<SolicitudCreada> {
    const fecha = fechaComercial(dias);
    const posibles = clientes.filter((c) => c.creadoEn <= fecha && c.habilitado);
    const cliente = probabilidad(0.08) ? prueba : elegir(posibles.length ? posibles : clientes);

    // Que pide: uno o dos servicios
    const principal = ponderado<TipoServicio>([["REPARACION", 35], ["LIMPIEZA", 20], ["FORMATEO", 18], ["OPTIMIZACION", 12], ["INSTALACION_SOFTWARE", 8], ["OTRO", 7]]);
    const servicios = new Set<TipoServicio>([principal]);
    if (principal !== "OTRO" && probabilidad(0.3)) servicios.add(elegir(["LIMPIEZA", "FORMATEO", "OPTIMIZACION", "INSTALACION_SOFTWARE"] as const));
    const lista = [...servicios];
    const tipoEquipo = servicios.has("REPARACION") ? ponderado<TipoEquipo>([["PC_FIJA", 45], ["NOTEBOOK", 45], ["IMPRESORA", 10]]) : null;
    const programas = servicios.has("INSTALACION_SOFTWARE")
      ? [elegir(["WIN10", "WIN11"]), ...software.slice(2).filter(() => probabilidad(0.5))]
      : [];
    const datos = {
      servicios: lista,
      software: programas,
      conBackup: servicios.has("FORMATEO") && probabilidad(0.5),
      conPastaTermica: servicios.has("LIMPIEZA") && probabilidad(0.5),
      conSSD: servicios.has("OPTIMIZACION") && probabilidad(0.4),
    };
    const { precios, precioEstimado } = await preciosDeSolicitud(codigosDeSolicitud(datos));
    const descripcion = tipoEquipo ? elegir(PROBLEMAS[tipoEquipo]) : servicios.has("OTRO") ? elegir(OTROS) : elegir(COMENTARIOS);

    // Historial: la creacion la hace el cliente, el resto el admin, con fechas crecientes
    const camino = caminoHasta(estadoFinal(dias));
    const cambios: { estado: EstadoSolicitud; fecha: Date }[] = [{ estado: "PENDIENTE", fecha }];
    for (const estado of camino.slice(1)) {
      const anterior = cambios[cambios.length - 1].fecha;
      const espera = estado === "EN_REVISION" ? [12, 72] : estado === "CERRADA" ? [24, 120] : [2, 48];
      cambios.push({ estado, fecha: despues(anterior, espera[0], espera[1]) });
    }
    const final = cambios[cambios.length - 1];

    const respuestas: Prisma.RespuestaSolicitudCreateManySolicitudInput[] = [];
    for (const c of cambios.slice(1)) {
      const mensaje = mensajePara(c.estado, precioEstimado);
      if (mensaje) respuestas.push({ idUsuario: admin.id, mensaje, fecha: new Date(c.fecha.getTime() + 60 * 1000) });
    }

    const solicitud = await prisma.solicitudServicio.create({
      data: {
        idUsuario: cliente.id,
        servicios: lista,
        tipoEquipo,
        software: programas,
        conBackup: datos.conBackup,
        conPastaTermica: datos.conPastaTermica,
        conSSD: datos.conSSD,
        precios: precios as unknown as Prisma.InputJsonValue,
        precioEstimado,
        descripcion,
        estado: final.estado,
        fecha,
        actualizadoEn: respuestas.length ? respuestas[respuestas.length - 1].fecha : final.fecha,
        historial: {
          create: cambios.map((c, i) => ({
            idUsuario: i === 0 ? cliente.id : admin.id,
            estadoAnterior: i === 0 ? null : cambios[i - 1].estado,
            estadoNuevo: c.estado,
            fecha: c.fecha,
          })),
        },
        respuestas: { createMany: { data: respuestas } },
      },
    });
    return { idSolicitud: solicitud.idSolicitud, idUsuario: cliente.id, cliente: cliente.nombreCompleto, estado: final.estado, fecha, cambios };
  }
}

// ─── Notificaciones ───────────────────────────────────────────────────
// Solo de los ultimos dias (como si se hubieran ido generando): las de mas de 3 dias, leidas.

async function cargarNotificaciones(
  admin: Usuario,
  ventas: { idVenta: number; idUsuario: number; fecha: Date; estado: string }[],
  solicitudes: SolicitudCreada[],
) {
  const tipos = new Map((await prisma.tipoNotificacion.findMany()).map((t) => [t.codigo, t.idTipoNotificacion]));
  const data: Prisma.NotificacionCreateManyInput[] = [];
  const leida = (fecha: Date) => ahora.getTime() - fecha.getTime() > 3 * DIA;
  const agregar = (codigo: string, n: Omit<Prisma.NotificacionCreateManyInput, "idTipoNotificacion">) => {
    const idTipoNotificacion = tipos.get(codigo);
    if (idTipoNotificacion) data.push({ ...n, idTipoNotificacion });
  };

  for (const v of ventas.filter((v) => ahora.getTime() - v.fecha.getTime() < 14 * DIA)) {
    agregar("VENTA_CONFIRMADA", { idUsuario: v.idUsuario, idVenta: v.idVenta, fecha: v.fecha, leida: leida(v.fecha) });
    agregar("ADMIN_VENTA_NUEVA", { idUsuario: admin.id, idVenta: v.idVenta, fecha: v.fecha, leida: leida(v.fecha) });
    if (v.estado !== "Pagado") {
      const fecha = despues(v.fecha, 4, 30);
      agregar("VENTA_ESTADO", { idUsuario: v.idUsuario, idVenta: v.idVenta, fecha, leida: leida(fecha), datos: { estado: v.estado } });
    }
  }
  for (const s of solicitudes.filter((s) => ahora.getTime() - s.fecha.getTime() < 21 * DIA)) {
    agregar("SOLICITUD_CREADA", { idUsuario: s.idUsuario, idSolicitud: s.idSolicitud, fecha: s.fecha, leida: true });
    agregar("ADMIN_SOLICITUD_NUEVA", {
      idUsuario: admin.id,
      idSolicitud: s.idSolicitud,
      fecha: s.fecha,
      leida: s.estado !== "PENDIENTE",
      datos: { cliente: s.cliente },
    });
    for (const c of s.cambios.slice(1)) {
      agregar("SOLICITUD_ESTADO", { idUsuario: s.idUsuario, idSolicitud: s.idSolicitud, fecha: c.fecha, leida: leida(c.fecha), datos: { estado: c.estado } });
    }
  }
  if (data.length) await prisma.notificacion.createMany({ data });
  return data.length;
}
