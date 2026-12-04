import type { ProductoResumen } from "./catalogo.types";
import type {
  Faltante,
  Incompatibilidad,
  PasoArmador,
  PotenciaCalculada,
} from "./armador.compatibilidad";

// Producto que se puede elegir en un paso del armador, con los datos que
// sirven para explicar por que es (o no) compatible.
// paso: el tipo de componente, o "Perifericos" (monitor, mouse...: sin consumo ni especificaciones)
export type ProductoArmador = ProductoResumen & {
  paso: PasoArmador;
  watts: number;
  especificaciones: { nombre: string; valor: string; unidad: string | null }[];
};

// POST /api/armador/compatibles
export interface CompatiblesRespuesta {
  tipo: PasoArmador;
  productos: ProductoArmador[]; // compatibles con lo elegido, ordenados por precio
  incompatibles: { producto: ProductoArmador; motivos: Incompatibilidad[] }[];
}

// POST /api/armador/validar
export interface ValidacionArmado {
  valida: boolean; // sin incompatibilidades
  completa: boolean; // sin componentes obligatorios faltantes
  incompatibilidades: Incompatibilidad[];
  faltantes: Faltante[];
  potencia: PotenciaCalculada;
  total: number; // precio total en pesos
}

// POST /api/armador/fuente-sugerida
export interface FuenteSugeridaRespuesta {
  potencia: PotenciaCalculada;
  // Con stock, compatibles y con potencia >= la recomendada, de la mas barata a la mas cara
  fuentes: ProductoArmador[];
}

// GET /api/armador/presets
export interface PresetArmado {
  id: number;
  nombre: string;
  potenciaWatts: number; // consumo estimado al guardarlo
  componentes: { producto: ProductoArmador; cantidad: number }[];
}

// ─── Armados recomendados (/api/armador/recomendados y /api/admin/armados-recomendados) ───

// OK: se puede comprar. Si no, hay que reemplazarlo (o quitarlo) antes de comprar el armado.
export type EstadoComponenteRecomendado = "OK" | "SIN_STOCK" | "STOCK_INSUFICIENTE" | "INACTIVO";

export interface ComponenteRecomendado {
  producto: ProductoArmador;
  cantidad: number;
  estado: EstadoComponenteRecomendado;
  // Solo si estado no es OK: el producto del mismo tipo, con stock y compatible con el resto,
  // de precio mas parecido. null si no hay ninguno (o es un periferico).
  reemplazo: ProductoArmador | null;
}

export interface ArmadoRecomendadoDto {
  id: number;
  nombre: string; // en el idioma pedido (si no tiene traduccion, en espanol)
  descripcion: string;
  icono: string;
  orden: number;
  activo: boolean;
  componentes: ComponenteRecomendado[]; // en el orden de los pasos del armador
  // Con los precios de hoy y las ofertas vigentes: total sin IVA, totalFinal con IVA (lo que se cobra)
  total: number;
  totalFinal: number;
  // Sin las ofertas (para mostrar el ahorro): iguales a total/totalFinal si ningun componente esta en oferta
  totalSinOferta: number;
  totalFinalSinOferta: number;
  potencia: PotenciaCalculada;
  valida: boolean; // sin incompatibilidades
  completa: boolean; // con todos los componentes obligatorios
  disponible: boolean; // valida, completa y todos los componentes en estado OK: se puede comprar tal cual
}

// Para el admin: los textos tal como estan cargados, en los dos idiomas
export interface ArmadoRecomendadoAdmin extends ArmadoRecomendadoDto {
  textos: { nombre: string; nombreEN: string | null; descripcion: string; descripcionEN: string | null };
}
