import { z } from "zod";
import { AppError } from "../utils/AppError";

// Cliente de la API del mayorista Elit (documentacion: https://www.elit.com.ar/mi-cuenta/integracion-api).
// Limite: 20.000 consultas de catalogo por mes. Por eso nunca se llama desde una pantalla: se guarda
// una copia del catalogo en la base (src/utils/proveedor.ts).
const BASE = (process.env.ELIT_API_URL || "https://clientes.elit.com.ar/v1/api").replace(/\/$/, "");
const POR_PAGINA = 5000; // maximo de la API: el catalogo entero suele entrar en una sola consulta
const MAX_PAGINAS = 20;
const TIMEOUT_MS = 120_000; // el catalogo completo puede tardar hasta un minuto

const credenciales = () => ({
  user_id: Number(process.env.ELIT_USER_ID),
  token: (process.env.ELIT_TOKEN ?? "").trim(),
});

// La URL es de Elit (o del servidor configurado en ELIT_API_URL)
export function hostDeElit(url: string) {
  try {
    const { hostname } = new URL(url);
    return hostname === "elit.com.ar" || hostname.endsWith(".elit.com.ar") || hostname === new URL(BASE).hostname;
  } catch {
    return false;
  }
}

export function elitConfigurado() {
  const { user_id, token } = credenciales();
  return Number.isInteger(user_id) && user_id > 0 && token !== "";
}

// Postgres no acepta el caracter nulo en un texto
const texto = (max: number) =>
  z
    .union([z.string(), z.number()])
    .nullish()
    .transform((v) => String(v ?? "").replace(/\0/g, "").trim().slice(0, max));

const urlHttp = z.unknown().transform((v) => (typeof v === "string" && /^https?:\/\//i.test(v) && v.length <= 1000 ? v : null));

const itemSchema = z.object({
  id: z.coerce.number().int().positive(),
  codigo_alfa: texto(100),
  codigo_producto: texto(200),
  nombre: texto(200).pipe(z.string().min(1)),
  marca: texto(100),
  categoria: texto(200),
  sub_categoria: texto(200),
  descripcion: texto(5000),
  precio: z.coerce.number().min(0).max(9_999_999_999), // costo sin impuestos
  iva: z.coerce.number().min(0).max(100),
  impuesto_interno: z.coerce.number().min(0).max(100).nullish(),
  moneda: z.coerce.number().pipe(z.union([z.literal(1), z.literal(2)])), // 1 = pesos, 2 = dolares
  stock_total: z.coerce.number().nullish(),
  imagenes: z.array(z.unknown()).nullish(),
  link: urlHttp,
  actualizado_iso: z.coerce.date().nullish().catch(null),
});

const respuestaSchema = z.object({
  paginador: z.object({ total: z.coerce.number().int().min(0) }),
  resultado: z.array(z.unknown()),
});

export interface ProductoElit {
  idElit: number;
  codigoAlfa: string;
  codigoProducto: string;
  nombre: string;
  marca: string;
  categoria: string;
  subCategoria: string;
  descripcion: string;
  imagenUrl: string | null;
  link: string | null;
  costo: number;
  moneda: "ARS" | "USD";
  alicuotaIva: number;
  impuestoInterno: number;
  stock: number;
}

function mapear(crudo: unknown): { producto: ProductoElit; actualizado: Date | null } | null {
  const r = itemSchema.safeParse(crudo);
  if (!r.success) return null;
  const p = r.data;
  return {
    producto: {
      idElit: p.id,
      codigoAlfa: p.codigo_alfa,
      codigoProducto: p.codigo_producto,
      nombre: p.nombre,
      marca: p.marca || "Sin marca",
      categoria: p.categoria,
      subCategoria: p.sub_categoria,
      descripcion: p.descripcion,
      imagenUrl: urlHttp.parse(p.imagenes?.[0]),
      link: p.link,
      costo: Math.round(p.precio * 10_000) / 10_000,
      moneda: p.moneda === 2 ? "USD" : "ARS",
      alicuotaIva: Math.round(p.iva * 1000) / 1000,
      impuestoInterno: Math.round((p.impuesto_interno ?? 0) * 1000) / 1000,
      stock: Math.min(1_000_000, Math.max(0, Math.floor(p.stock_total ?? 0))),
    },
    actualizado: p.actualizado_iso ?? null,
  };
}

async function pedirPagina(params: URLSearchParams, timeoutMs: number) {
  let res: Response;
  let cuerpo: unknown;
  try {
    res = await fetch(`${BASE}/productos?${params.toString().replace(/\+/g, "%20")}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credenciales()),
      signal: AbortSignal.timeout(timeoutMs),
    });
    cuerpo = await res.json().catch(() => null);
  } catch {
    // No se incluye el error original: el pedido lleva el token
    throw new AppError(502, "No se pudo conectar con Elit. Probá de nuevo en unos minutos.");
  }

  if (res.status === 429) throw new AppError(429, "Se llegó al límite mensual de consultas de la API de Elit.");
  const datos = respuestaSchema.safeParse(cuerpo);
  if (!res.ok || !datos.success) {
    const detalle = JSON.stringify(cuerpo ?? "");
    if (/bad credentials|invalid user_id/i.test(detalle)) {
      throw new AppError(502, "Elit rechazó las credenciales. Revisá ELIT_USER_ID y ELIT_TOKEN en el .env.");
    }
    if (/api is disabled|cliente deshabilitado/i.test(detalle)) {
      throw new AppError(502, "La cuenta o la API de Elit está deshabilitada.");
    }
    throw new AppError(502, `Elit respondió con un error (${res.status}).`);
  }

  const restantes = res.headers.get("x-ratelimit-remaining");
  return { ...datos.data, restantes: restantes && Number.isInteger(Number(restantes)) ? Number(restantes) : null };
}

export interface CatalogoElit {
  productos: ProductoElit[];
  idsRecibidos: Set<number>; // tambien los que no se pudieron leer: siguen existiendo en Elit
  descartados: number;
  ultimoCambio: Date | null;
  consultasRestantes: number | null;
}

// "AAAA-MM-DD HH:MM"
const formatoElit = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ");

interface Pedido {
  desde?: Date | null; // solo lo modificado a partir de esa fecha
  ids?: number[]; // solo esos productos (todos en una consulta)
  timeoutMs?: number;
}

// Sin "desde" ni "ids" trae el catalogo completo
export async function traerCatalogo({ desde, ids, timeoutMs = TIMEOUT_MS }: Pedido = {}): Promise<CatalogoElit> {
  if (!elitConfigurado()) throw new AppError(409, "Falta configurar ELIT_USER_ID y ELIT_TOKEN en el .env del backend.");

  const porId = new Map<number, ProductoElit>();
  const idsRecibidos = new Set<number>();
  let descartados = 0;
  let ultimoCambio: Date | null = null;
  let consultasRestantes: number | null = null;

  for (let pagina = 0; pagina < MAX_PAGINAS; pagina++) {
    const offset = pagina * POR_PAGINA;
    const params = new URLSearchParams({ limit: String(POR_PAGINA), offset: String(offset) });
    if (desde) params.set("actualizacion", formatoElit(desde));
    if (ids) params.set("id", ids.join(","));
    const { paginador, resultado, restantes } = await pedirPagina(params, timeoutMs);
    consultasRestantes = restantes ?? consultasRestantes;

    for (const crudo of resultado) {
      const id = Number((crudo as { id?: unknown } | null)?.id);
      if (Number.isInteger(id)) idsRecibidos.add(id);
      const item = mapear(crudo);
      if (!item) {
        descartados++;
        continue;
      }
      porId.set(item.producto.idElit, item.producto);
      if (item.actualizado && (!ultimoCambio || item.actualizado > ultimoCambio)) ultimoCambio = item.actualizado;
    }

    if (offset + POR_PAGINA >= paginador.total) {
      return { productos: [...porId.values()], idsRecibidos, descartados, ultimoCambio, consultasRestantes };
    }
    if (resultado.length === 0) break;
  }
  // Un catalogo cortado haria pasar por discontinuados a los productos que faltan
  throw new AppError(502, "Elit devolvió el catálogo incompleto. Se conserva la copia anterior.");
}
