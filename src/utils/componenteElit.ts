import { prisma } from "./prisma";
import { sanearComponente, type CatalogoIA, type SugerenciaProducto } from "./analisisProducto";

// Datos de componente de PC a partir de lo que informa Elit, sin IA: el tipo sale de la subcategoria y los
// atributos de la descripcion, que Elit arma como "Atributo: valor. Atributo: valor. ...".
// Muchos productos vienen sin descripcion o con datos sueltos: lo que falta lo completa el admin, a mano o con IA.

export interface ProductoConFicha {
  nombre: string;
  subCategoria: string;
  descripcion: string;
}

const limpio = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Elit escribe "Sí", "SÍ" y "Sï"
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

// Un punto separa atributos solo si despues viene otro "Nombre: " (hay valores como "3.40GHz" y nombres como "puertos m.2")
export function leerFicha(descripcion: string): Map<string, string> {
  const ficha = new Map<string, string>();
  for (const parte of descripcion.split(/\.\s+(?=(?:[^.:]|\.(?=\S)){2,70}:\s)/)) {
    const i = parte.indexOf(": ");
    if (i === -1) continue;
    const valor = parte.slice(i + 2).trim().replace(/\.$/, "");
    if (valor && !/^(n\/a|no disponible|-)$/i.test(valor)) ficha.set(limpio(parte.slice(0, i)), valor);
  }
  return ficha;
}

type Atributos = Record<string, string | null | undefined>;
interface Lectura {
  tipo: string; // nombre de TipoComponente
  watts?: number | null;
  atributos: Atributos;
}
type Dato = (nombre: string) => string | undefined;

const siNo = (v: string | undefined) => (!v ? null : /^si\b/.test(limpio(v)) ? "Si" : /^(no|s\/)/.test(limpio(v)) ? "No" : null);
const rgb = (v: string | undefined) => (!v ? null : /argb/i.test(v) ? "ARGB" : /rgb/i.test(v) || siNo(v) === "Si" ? "RGB" : siNo(v));
const numeros = (v: string | undefined) => [...(v ?? "").replace(/,/g, ".").matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
const primero = (v: string | undefined) => numeros(v)[0]?.toString();
const buscar = (texto: string, patron: RegExp) => texto.match(patron)?.[1];

// "LGA 1700", "FCLGA1851" -> "LGA1700", "LGA1851"
const socket = (v: string | undefined) => v?.toUpperCase().replace(/\s+/g, "").replace(/^FCLGA/, "LGA");
// "PCI Express 5.0", "PCIe 4.0 NVMe", "50" -> "PCIe 5.0"
const pcie = (v: string | undefined) => {
  const m = v?.match(/^(?:.*pci\s*e(?:xpress)?\s*)?([345])\.?0\b/i);
  return m ? `PCIe ${m[1]}.0` : null;
};
const enGhz = (v: string | undefined) => {
  const n = numeros(v)[0];
  return n === undefined ? null : String(n > 100 ? n / 1000 : n);
};
const enGb = (v: string | undefined) => {
  const m = v?.replace(",", ".").match(/(\d+(?:\.\d+)?)\s*(TB|GB)/i);
  return m ? String(Number(m[1]) * (m[2].toUpperCase() === "TB" ? 1000 : 1)) : null;
};
const color = (v: string | undefined) => (!v ? null : /^black$/i.test(v) ? "Negro" : /^white$/i.test(v) ? "Blanco" : v);

const FORMATOS_MOTHER: string[] = ["E-ATX", "ATX", "mATX", "Mini-ITX"]; // de mayor a menor
const formatoMother = (v: string): string | null => {
  const f = limpio(v).replace(/[\s-]/g, "");
  return f === "eatx" ? "E-ATX" : f === "atx" ? "ATX" : /^(microatx|matx)$/.test(f) ? "mATX" : f === "miniitx" ? "Mini-ITX" : null;
};
// Elit a veces informa solo el formato mas grande: en ese gabinete tambien entran los mas chicos
const mothersSoportadas = (v: string | undefined) => {
  const formatos = (v ?? "").split(/[,/]/).map(formatoMother).filter((f) => f !== null);
  if (formatos.length === 0) return null;
  const mayor = Math.min(...formatos.map((f) => FORMATOS_MOTHER.indexOf(f)));
  return (formatos.length === 1 ? FORMATOS_MOTHER.slice(mayor) : FORMATOS_MOTHER.filter((f) => formatos.includes(f))).join(" / ");
};

function cpu(d: Dato, nombre: string): Lectura {
  const memoria = [...new Set((d("tipo de memoria ram") ?? "").toUpperCase().match(/DDR\d/g) ?? [])];
  const tdp = numeros(d("tdp"))[0];
  return {
    tipo: "CPU",
    watts: tdp ? Math.round(tdp) : null,
    atributos: {
      Socket: socket(d("socket") ?? buscar(nombre, /\b(AM[45]|LGA\s?\d{4})\b/i)),
      Nucleos: primero(d("nucleos totales")),
      Hilos: primero(d("hilos totales")),
      Frecuencia: enGhz(d("frecuencia base")),
      "Frecuencia turbo": enGhz(d("frecuencia maxima")),
      TDP: tdp?.toString(),
      "Graficos integrados": siNo(d("graficos integrados")),
      "Memoria soportada": memoria.join(" / "),
      "Cooler incluido": siNo(d("cpu cooler incluido")),
      Litografia: buscar(d("litografia") ?? "", /(\d+)\s*nm/i), // "Intel 7" no son nanometros
    },
  };
}

function motherboard(d: Dato, nombre: string): Lectura {
  const chipset = /\b([ABHQWXZ]\d{3}E?)(?=M?\b)/i;
  const pci = pcie(d("version de pci express"));
  const wifiNombre = buscar(nombre, /wi-?fi\s?(6E|[567])/i);
  const wifi = siNo(d("wifi"));
  return {
    tipo: "Motherboard",
    atributos: {
      Socket: socket(d("socket") ?? buscar(nombre, /\b(AM[45]|LGA\s?\d{4})\b/i)),
      "Tipo de RAM": buscar((d("tipo de memoria ram") ?? nombre).toUpperCase(), /(DDR\d)/),
      Formato: formatoMother(d("factor de forma") ?? ""),
      Chipset: (buscar(d("chipset") ?? "", chipset) ?? buscar(nombre, chipset))?.toUpperCase(),
      "Slots de memoria": primero(d("cantidad de slots de memoria ram")),
      "Ranuras M.2": primero(d("cantidad de puertos m.2")),
      "Puertos SATA": primero(d("cantidad de puertos sata")),
      "PCIe principal": pci && `${pci} x16`,
      WiFi: wifi === "No" ? "No" : wifiNombre ? `WiFi ${wifiNombre.toUpperCase()}` : wifi,
      Bluetooth: siNo(d("bluetooth")),
    },
  };
}

// "ASUS PROART RTX5070TI-O16G" -> "RTX 5070 Ti". Algunos nombres vienen cortados ("RTX5070T"): esos no se leen
function chipDelNombre(nombre: string): string | undefined {
  const m = nombre.match(/\b(RTX|GTX|GT|RX)\s?-?(\d{3,4})\s?(TI\s?SUPER|TI|SUPER|XTX|XT|GRE)?(?![A-Z0-9])/i);
  if (!m) return undefined;
  const sufijo = m[3]?.toUpperCase().replace("TI", "Ti").replace("SUPER", "Super").replace(/^TiS/, "Ti S");
  return [m[1].toUpperCase(), m[2], sufijo].filter(Boolean).join(" ");
}

function gpu(d: Dato, nombre: string): Lectura {
  const chip = d("gpu")?.replace(/^(nvidia|amd)\s+/i, "").trim() ?? chipDelNombre(nombre);
  const conector = d("conector de alimentacion");
  const pines = conector?.match(/(\d)\s*x\s*(6|8)\b/i);
  const salidas = [
    [numeros(d("puertos displayport"))[0], "DisplayPort"],
    [numeros(d("puertos hdmi"))[0], "HDMI"],
  ].filter(([n]) => n);
  return {
    tipo: "GPU",
    // El consumo no lo informa Elit y define la fuente que se recomienda: no se estima
    atributos: {
      Memoria: enGb(d("tamano de la memoria de video")) ?? buscar(nombre, /\bO?(\d{1,2})\s?GB?\b/i), // "O16G", "12GB"
      "Tipo de memoria": d("tipo de memoria de video")?.toUpperCase(),
      "Chip grafico": chip && (/^(RTX|GTX|GT)\b/i.test(chip) ? `GeForce ${chip}` : /^RX\b/i.test(chip) ? `Radeon ${chip}` : chip),
      "Frecuencia boost": primero(d("frecuencia maxima")),
      Interfaz: pcie(d("bus estandar")),
      "Conectores de energia": !conector
        ? null
        : siNo(conector) === "No"
          ? "Sin conector externo"
          : /16|12v/i.test(conector)
            ? "1x 16 pines (12V-2x6)"
            : pines && `${pines[1]}x ${pines[2]} pines`,
      "Fuente recomendada": primero(d("fuente recomendada")),
      "Salidas de video": salidas.map(([n, s]) => `${n}x ${s}`).join(", "),
    },
  };
}

function ram(d: Dato, nombre: string, formato: string): Lectura {
  const kit = d("unidades x kit")?.match(/(\d+)\s*x\s*(\d+)\s*GB/i);
  return {
    tipo: "RAM",
    atributos: {
      Capacidad: kit ? String(Number(kit[1]) * Number(kit[2])) : enGb(d("tamano de memoria ram") ?? nombre),
      Tipo: buscar((d("tipo de memoria ram") ?? nombre).toUpperCase(), /(DDR\d)/),
      Frecuencia: primero(d("velocidad maxima de memoria ram")) ?? buscar(nombre, /(\d{4,5})\s*mhz/i),
      Modulos: kit ? kit[1] : primero(d("unidades x kit")),
      "Latencia CAS": primero(d("latencia cas (cl)") ?? d("cas (cl) / latencia")) ?? buscar(nombre, /\bCL\s?(\d{2})\b/i),
      Voltaje: primero(d("voltaje base")),
      Formato: formato,
      RGB: rgb(d("iluminacion")),
    },
  };
}

function fuente(d: Dato, nombre: string): Lectura {
  const certificacion = d("certificacion");
  const formato = d("factor de forma") ?? "";
  const modular = limpio(d("anclaje de conectores") ?? "");
  return {
    tipo: "Fuente",
    watts: 0, // entrega energia, no consume
    atributos: {
      Potencia: primero(d("potencia")) ?? buscar(nombre, /\b(\d{3,4})\s?W\b/i),
      Certificacion: certificacion && (limpio(certificacion) === "estandar" ? "Sin certificacion" : certificacion.replace(/80 plus/i, "80 Plus")),
      Modular: /full/.test(modular) ? "Full modular" : /semi/.test(modular) ? "Semi modular" : /fijo|no modular/.test(modular) ? "No" : modular ? "Modular" : null,
      Formato: buscar(formato.toUpperCase(), /^(ATX|SFX-L|SFX)/),
      "ATX 3.x (conector 12V-2x6)": /atx 3/i.test(formato) ? "Si" : null,
    },
  };
}

function gabinete(d: Dato): Lectura {
  return {
    tipo: "Gabinete",
    watts: 0,
    atributos: {
      Formato: d("factor de forma")?.replace(/^super /i, ""),
      "Motherboards soportadas": mothersSoportadas(d("motherboards compatibles")),
      "Panel lateral": d("material del panel lateral"),
      "Fuente incluida": siNo(d("fuente incluida")),
      Color: color(d("color")),
      "Fuentes soportadas": d("fuentes compatibles"),
    },
  };
}

function disco(d: Dato, nombre: string, esSsd: boolean): Lectura {
  const interfaz = d("interfaz de conexion") ?? "";
  const esNvme = /nvme|pcie/i.test(interfaz || nombre);
  const pci = pcie(interfaz.replace(/^nvme\s*/i, ""));
  return {
    tipo: "Almacenamiento",
    atributos: {
      Capacidad: enGb(d("capacidad")),
      Tipo: !esSsd ? "HDD" : esNvme ? "NVMe" : /sata/i.test(interfaz || nombre) ? "SSD SATA" : null,
      Formato: d("factor de forma"),
      Interfaz: /sata/i.test(interfaz) ? "SATA III" : pci && `${pci} x4`,
      "Lectura secuencial": primero(d("velocidad de lectura maxima") ?? d("velocidad de transferencia")),
      "Escritura secuencial": primero(d("velocidad de escritura maxima")),
      RPM: primero(d("velocidad rotacion")),
    },
  };
}

// En "Coolers" Elit mezcla refrigeracion liquida, coolers de CPU, ventiladores, pasta termica y accesorios
function cooler(d: Dato, nombre: string): Lectura | null {
  const n = limpio(nombre);
  const tipo = limpio(d("tipo") ?? "");
  const medida = primero(d("tamano del fan cooler"));
  const velocidades = numeros(d("velocidad")); // "690-2500 RPM"
  const luces = rgb(d("iluminacion")) ?? (/\bargb\b/.test(n) ? "ARGB" : /\brgb\b/.test(n) ? "RGB" : null);
  if (/pasta|thermal|controlador|\bhub\b|soporte|bracket|adaptador|cable/.test(n)) return null;
  if (/ventilador|^fan\b/.test(n)) {
    return {
      tipo: "Ventiladores",
      atributos: {
        Diametro: medida ?? buscar(n, /\b(80|92|120|140|200)\s?mm/),
        Unidades: primero(d("unidades x kit") ?? d("cantidad de fan coolers")),
        "Velocidad maxima": velocidades[velocidades.length - 1]?.toString(),
        RGB: luces,
      },
    };
  }
  if (/water|liquid/.test(n) || /liquid/.test(tipo)) {
    return {
      tipo: "Refrigeracion liquida",
      atributos: {
        Radiador: buscar(n, /\b(120|140|240|280|360|420)(?:mm)?\b/),
        Ventiladores: primero(d("cantidad de fan coolers")),
        "TDP soportado": primero(d("tdp")),
        "Pantalla LCD": /\blcd\b/.test(n) ? "Si" : null,
        RGB: luces,
      },
    };
  }
  if (/air cooler|cpu/.test(n) || /^air/.test(tipo)) {
    return { tipo: "Cooler CPU", atributos: { "TDP soportado": primero(d("tdp")), Ventilador: medida, RGB: luces } };
  }
  return null;
}

function leer(p: ProductoConFicha): Lectura | null {
  const ficha = leerFicha(p.descripcion);
  const d: Dato = (nombre) => ficha.get(nombre);
  switch (limpio(p.subCategoria)) {
    case "procesadores":
      return cpu(d, p.nombre);
    case "motherboards":
      return motherboard(d, p.nombre);
    case "placas de video":
      return gpu(d, p.nombre);
    case "memorias pc":
      return ram(d, p.nombre, "DIMM");
    case "memorias notebook":
      return ram(d, p.nombre, "SO-DIMM");
    case "fuentes":
      return fuente(d, p.nombre);
    case "gabinetes":
      return gabinete(d);
    case "discos internos ssd":
      return disco(d, p.nombre, true);
    case "discos internos":
      return disco(d, p.nombre, false);
    case "coolers":
      return cooler(d, p.nombre);
    case "placas de red":
      return { tipo: "Placa de red", atributos: {} };
    default:
      return null;
  }
}

export type ComponenteSugerido = NonNullable<SugerenciaProducto["componente"]> & { wattsEstimados: boolean };

// Consumo tipico (mediana) de los productos de la tienda, por tipo. Solo para los que consumen poco: el de un
// procesador o una placa de video cambia mucho entre modelos y no se puede estimar.
export async function consumosTipicos(): Promise<Map<number, number>> {
  const filas = await prisma.$queryRaw<{ id: number; watts: number }[]>`
    SELECT c."id_tipo_componente" AS id, PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY c."watts_requeridos")::float AS watts
    FROM "componentes_pc" c JOIN "tipos_componente" t USING ("id_tipo_componente")
    WHERE t."nombre" NOT IN ('CPU', 'GPU')
    GROUP BY 1`;
  return new Map(filas.map((f) => [f.id, Math.round(f.watts)]));
}

// null = no parece un componente de PC. Usa solo tipos y atributos que existen en la base.
export function componenteDeElit(p: ProductoConFicha, catalogo: CatalogoIA, tipicos: Map<number, number>): ComponenteSugerido | null {
  const lectura = leer(p);
  if (!lectura) return null;
  const componente = sanearComponente(
    {
      tipoComponente: lectura.tipo,
      wattsRequeridos: lectura.watts ?? null,
      atributos: Object.entries(lectura.atributos).flatMap(([nombre, valor]) => (valor ? [{ nombre, valor }] : [])),
    },
    catalogo,
  );
  if (!componente) return null;
  const tipico = componente.wattsRequeridos === null ? tipicos.get(componente.idTipoComponente) : undefined;
  return tipico === undefined
    ? { ...componente, wattsEstimados: false }
    : { ...componente, wattsRequeridos: tipico, wattsEstimados: true };
}
