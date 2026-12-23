import type { ServicioResumen } from "./servicios";
import type { ComponenteSugerido } from "./componenteElit";

export interface Paginacion {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface Paginado<T> {
  data: T[];
  paginacion: Paginacion;
}

export interface CategoriaResumen {
  id: number;
  nombre: string;
}

// Oferta vigente de un producto. precio/precioFinal del producto ya tienen el descuento;
// aca van los precios normales (para mostrarlos tachados) y el % para el badge.
export interface OfertaVigente {
  precioOriginal: number; // sin IVA
  precioFinalOriginal: number; // con IVA
  porcentaje: number; // % OFF redondeado
  fin: string | null; // ISO; null = sin fecha de fin
}

export interface PreciosCatalogo {
  precio: number; // en pesos, sin IVA (con la oferta aplicada)
  precioFinal: number; // en pesos, con IVA: lo que se cobra (con la oferta aplicada)
  alicuotaIva: number; // 21 o 10.5
  oferta: OfertaVigente | null;
}

interface ProductoComun extends PreciosCatalogo {
  id: number;
  nombre: string;
  descripcion: string;
  marca: string;
  stock: number;
  imagenUrl: string | null;
  nuevoIngreso: boolean; // lo marca el admin (logo de "nuevo ingreso")
  categoria: CategoriaResumen;
}

export interface AtributoComponente {
  nombre: string;
  valor: string;
  unidad: string | null;
  numerico: boolean;
  mejorValor: "MAYOR" | "MENOR" | null; // en el comparador: que valor conviene (null: no se destaca)
}

export type ProductoDetalle = ProductoComun &
  (
    | {
        esComponentePC: true;
        tipoComponente: string;
        wattsRequeridos: number;
        atributos: AtributoComponente[];
      }
    | {
        esComponentePC: false;
        tipoComponente: null;
        wattsRequeridos: null;
        atributos: [];
      }
  );

export type ProductoResumen = ProductoComun &
  (
    | { esComponentePC: true; tipoComponente: string }
    | { esComponentePC: false; tipoComponente: null }
  );

// /api/admin/productos: incluye los inactivos y la traduccion al ingles para editarla
export interface ProductoAdmin {
  id: number;
  nombre: string;
  descripcion: string;
  marca: { id: number; nombre: string };
  precio: number; // en pesos
  monedaBase: "USD" | "ARS"; // moneda en la que queda fijo el precio
  precioUsd: number | null; // valor fijo en dolares (solo con monedaBase USD)
  ivaIncluido: boolean; // si "precio" y "precioUsd" incluyen el IVA
  alicuotaIva: number; // 21 o 10.5
  stock: number;
  imagenUrl: string | null;
  activo: boolean;
  destacado: boolean;
  nuevoIngreso: boolean;
  // Oferta cargada (vigente o no). precioFinalConOferta: lo que se cobraria con ella (null si no baja el precio)
  oferta: {
    tipo: "PORCENTAJE" | "PRECIO_FINAL";
    valor: number;
    inicio: string | null;
    fin: string | null;
    vigente: boolean;
    precioFinalConOferta: number | null;
    precioFinalNormal: number;
  } | null;
  categoria: CategoriaResumen;
  proveedor: { codigo: string; link: string | null } | null; // producto del mayorista Elit (null = propio)
  traduccionEn: { nombre: string; descripcion: string } | null;
  // null = no es un componente de PC
  componente: {
    idTipoComponente: number;
    tipo: string;
    wattsRequeridos: number;
    atributos: { idAtributo: number; valor: string }[];
  } | null;
}

// GET /api/admin/proveedor/productos: catalogo del mayorista Elit (los costos son solo para el admin)
export interface ProductoProveedorAdmin {
  id: number; // id de Elit
  codigo: string;
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  subCategoria: string;
  imagenUrl: string | null;
  link: string | null;
  descripcion: string;
  // Datos de componente de PC que se pueden leer de lo que informa Elit (null = no parece un componente)
  componente: ComponenteSugerido | null;
  moneda: "ARS" | "USD"; // moneda del costo
  costoNeto: number; // sin IVA, con impuestos internos
  costoNetoArs: number | null; // null si esta en dolares y no hay cotizacion
  alicuotaIva: number;
  stock: number; // stock de Elit
  disponible: boolean; // false = Elit ya no lo vende
  publicable: boolean;
  idCategoriaSugerida: number | null; // categoria de la tienda
  // null = no esta en la tienda
  publicado: {
    idProducto: number;
    activo: boolean;
    componente: string | null; // tipo de componente cargado en la tienda (null = ninguno)
    stock: number; // stock en la tienda
    modo: "MARGEN" | "FIJO";
    margen: number | null;
    moneda: "ARS" | "USD";
    precioCargado: number; // con IVA, en "moneda", sin ofertas
    precioFinal: number; // lo que paga el cliente: en pesos, con IVA y con la oferta vigente
    ganancia: number | null; // en pesos, sin IVA (negativa = se vende por debajo del costo)
  } | null;
}

// GET /api/admin/marcas. categorias = ids de las categorias donde la marca tiene productos
export interface MarcaAdmin {
  id: number;
  nombre: string;
  categorias: number[];
}

// GET /api/admin/tipos-componente
export interface TipoComponenteAdmin {
  id: number;
  nombre: string;
  // Categorias donde ya hay componentes de este tipo (para sugerir el tipo al elegir la categoria)
  categorias: number[];
  atributos: {
    id: number;
    nombre: string;
    unidad: string | null;
    numerico: boolean;
    opciones: string[]; // las del seed + los valores que ya se cargaron
  }[];
}

// GET /api/carrito
// Un item del carrito es un producto o un servicio del armador (armado de PC, instalacion de Windows...).
// Los servicios van una sola vez y no tienen stock.
// subtotal: sin IVA; subtotalFinal: con IVA
export type ItemCarritoDetalle =
  | { tipo: "PRODUCTO"; producto: ProductoResumen; servicio: null; cantidad: number; subtotal: number; subtotalFinal: number }
  | { tipo: "SERVICIO"; producto: null; servicio: ServicioResumen; cantidad: number; subtotal: number; subtotalFinal: number };

// subtotal (sin IVA) + iva = total (lo que se paga)
export interface CarritoDetalle {
  items: ItemCarritoDetalle[];
  cantidadTotal: number;
  subtotal: number;
  iva: number;
  total: number;
}
