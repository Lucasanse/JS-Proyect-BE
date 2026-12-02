// Imagenes de los productos del seed, siempre locales (la demo tiene que andar sin internet).
//
// - Fotos reales: prisma/demo/imagenes/<slug del nombre>.<ext> (estan en el repo).
// - Si un producto no tiene foto, se genera una ilustracion SVG con el dibujo de su categoria,
//   la marca y el nombre.
//
// En los dos casos el archivo se deja en uploads/imagenes (la misma carpeta que las imagenes que
// sube el admin) y el producto guarda la ruta relativa /uploads/imagenes/seed-<slug>.<ext>,
// que sirve el BE y que el FE pide por el mismo host (proxy de Vite).

import fs from "node:fs";
import path from "node:path";
import { CARPETA_IMAGENES, RUTA_PUBLICA_IMAGENES } from "../../src/middlewares/subirImagen";

export const CARPETA_FOTOS = path.resolve(__dirname, "../demo/imagenes");
const PREFIJO = "seed-";

// "Monitor 24\" 144Hz" -> "monitor-24-144hz"
export const slug = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

let fotosPorSlug: Map<string, string> | null = null;
function fotos() {
  if (!fotosPorSlug) {
    const archivos = fs.existsSync(CARPETA_FOTOS) ? fs.readdirSync(CARPETA_FOTOS) : [];
    fotosPorSlug = new Map(archivos.map((a) => [path.parse(a).name, a]));
  }
  return fotosPorSlug;
}

// Escribe el archivo solo si cambio (asi correr el seed dos veces no toca el disco)
function escribirSiCambio(destino: string, contenido: Buffer) {
  if (fs.existsSync(destino) && fs.readFileSync(destino).equals(contenido)) return;
  fs.writeFileSync(destino, contenido);
}

export interface ProductoConImagen {
  nombre: string;
  marca: string;
  categoria: string;
  tipo?: string;
}

// Devuelve la URL local (relativa) de la imagen del producto, dejando el archivo en uploads/imagenes
export function imagenDeProducto(p: ProductoConImagen): string {
  fs.mkdirSync(CARPETA_IMAGENES, { recursive: true });
  const s = slug(p.nombre);
  const foto = fotos().get(s);
  const archivo = foto ? `${PREFIJO}${foto}` : `${PREFIJO}${s}.svg`;
  const contenido = foto
    ? fs.readFileSync(path.join(CARPETA_FOTOS, foto))
    : Buffer.from(ilustracion(p), "utf8");
  escribirSiCambio(path.join(CARPETA_IMAGENES, archivo), contenido);
  return `${RUTA_PUBLICA_IMAGENES}${archivo}`;
}

// Es una imagen del propio servidor (subida por el admin o del seed)
export const esImagenLocal = (url: string | null) => !!url && url.includes(RUTA_PUBLICA_IMAGENES);
// Es una imagen puesta por el seed (no una que subio el admin)
export const esImagenDelSeed = (url: string | null) => !!url && url.includes(`${RUTA_PUBLICA_IMAGENES}${PREFIJO}`);

// Borra de uploads/imagenes una imagen del seed que ya no se usa (ej. la ilustracion reemplazada por una foto)
export function borrarImagenDelSeed(url: string) {
  if (!esImagenDelSeed(url)) return;
  fs.rmSync(path.join(CARPETA_IMAGENES, path.basename(url)), { force: true });
}

// ─── Ilustraciones SVG ────────────────────────────────────────────────

const escapar = (texto: string) =>
  texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Color de fondo de cada categoria [claro, oscuro]
const COLORES: Record<string, [string, string]> = {
  Computadoras: ["#e0e7ff", "#4338ca"],
  Notebooks: ["#dbeafe", "#1d4ed8"],
  Procesadores: ["#fee2e2", "#b91c1c"],
  "Placas de Video": ["#dcfce7", "#15803d"],
  "Memorias RAM": ["#fef3c7", "#b45309"],
  Motherboards: ["#ccfbf1", "#0f766e"],
  Fuentes: ["#fae8ff", "#a21caf"],
  Almacenamiento: ["#e0f2fe", "#0369a1"],
  Teclados: ["#f3e8ff", "#7e22ce"],
  Mouse: ["#ffe4e6", "#be123c"],
  Auriculares: ["#ede9fe", "#6d28d9"],
  Perifericos: ["#fce7f3", "#be185d"],
  Monitores: ["#e0f2fe", "#0e7490"],
  Gabinetes: ["#f1f5f9", "#334155"],
  Refrigeracion: ["#cffafe", "#0891b2"],
  Conectividad: ["#d1fae5", "#047857"],
  "Sillas Gamer": ["#ffedd5", "#c2410c"],
  Insumos: ["#fef9c3", "#a16207"],
  Accesorios: ["#f5f5f4", "#57534e"],
};

// Dibujos de 200x200, en el color oscuro de la categoria (C) y blanco
const DIBUJOS: Record<string, (c: string) => string> = {
  Procesadores: (c) => `
    <g stroke="${c}" stroke-width="6" stroke-linecap="round">
      ${[50, 75, 100, 125, 150].map((x) => `<line x1="${x}" y1="18" x2="${x}" y2="38"/><line x1="${x}" y1="162" x2="${x}" y2="182"/><line x1="18" y1="${x}" x2="38" y2="${x}"/><line x1="162" y1="${x}" x2="182" y2="${x}"/>`).join("")}
    </g>
    <rect x="38" y="38" width="124" height="124" rx="14" fill="${c}"/>
    <rect x="62" y="62" width="76" height="76" rx="8" fill="#fff" opacity=".9"/>
    <rect x="80" y="80" width="40" height="40" rx="4" fill="${c}" opacity=".6"/>`,
  "Placas de Video": (c) => `
    <rect x="10" y="50" width="180" height="90" rx="12" fill="${c}"/>
    <rect x="30" y="140" width="70" height="14" rx="3" fill="#d4a017"/>
    ${[55, 145].map((x) => `<circle cx="${x}" cy="95" r="34" fill="#fff" opacity=".95"/><circle cx="${x}" cy="95" r="10" fill="${c}"/>
      ${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M${x} 95 l0 -28 a10 10 0 0 1 12 6 z" fill="${c}" opacity=".55" transform="rotate(${a} ${x} 95)"/>`).join("")}`).join("")}`,
  "Memorias RAM": (c) => `
    <rect x="8" y="60" width="184" height="70" rx="6" fill="${c}"/>
    ${[22, 64, 106, 148].map((x) => `<rect x="${x}" y="72" width="32" height="34" rx="3" fill="#fff" opacity=".85"/>`).join("")}
    <g fill="#d4a017">${Array.from({ length: 22 }, (_, i) => `<rect x="${14 + i * 8}" y="118" width="5" height="12"/>`).join("")}</g>
    <rect x="96" y="118" width="8" height="14" fill="${c}"/>`,
  Motherboards: (c) => `
    <rect x="20" y="20" width="160" height="160" rx="10" fill="${c}"/>
    <rect x="45" y="40" width="50" height="50" rx="4" fill="#fff" opacity=".9"/>
    ${[110, 122, 134, 146].map((x) => `<rect x="${x}" y="35" width="7" height="70" rx="2" fill="#fff" opacity=".7"/>`).join("")}
    <rect x="35" y="120" width="130" height="9" rx="2" fill="#fff" opacity=".8"/>
    <rect x="35" y="145" width="130" height="9" rx="2" fill="#fff" opacity=".6"/>
    <circle cx="160" cy="160" r="6" fill="#fff" opacity=".7"/>`,
  Fuentes: (c) => `
    <rect x="20" y="40" width="160" height="120" rx="10" fill="${c}"/>
    <circle cx="100" cy="100" r="46" fill="#fff" opacity=".9"/>
    ${[0, 45, 90, 135].map((a) => `<line x1="58" y1="100" x2="142" y2="100" stroke="${c}" stroke-width="5" transform="rotate(${a} 100 100)"/>`).join("")}
    <circle cx="100" cy="100" r="12" fill="${c}"/>`,
  Almacenamiento: (c) => `
    <rect x="35" y="25" width="130" height="150" rx="12" fill="${c}"/>
    <rect x="50" y="42" width="100" height="70" rx="6" fill="#fff" opacity=".9"/>
    <text x="100" y="88" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="30" fill="${c}">SSD</text>
    <g fill="#fff" opacity=".7">${[55, 75, 95, 115, 135].map((x) => `<rect x="${x}" y="135" width="10" height="24" rx="2"/>`).join("")}</g>`,
  Gabinetes: (c) => `
    <rect x="45" y="10" width="110" height="180" rx="10" fill="${c}"/>
    <rect x="58" y="24" width="84" height="152" rx="6" fill="#fff" opacity=".25"/>
    ${[60, 100, 140].map((y) => `<circle cx="100" cy="${y}" r="17" fill="none" stroke="#fff" stroke-width="5" opacity=".9"/>`).join("")}
    <circle cx="140" cy="18" r="3" fill="#fff"/>`,
  Refrigeracion: (c) => `
    <rect x="20" y="20" width="160" height="160" rx="22" fill="${c}"/>
    <circle cx="100" cy="100" r="66" fill="#fff" opacity=".9"/>
    ${[0, 72, 144, 216, 288].map((a) => `<path d="M100 100 C 95 70, 115 50, 130 45 C 128 70, 118 88, 100 100 Z" fill="${c}" opacity=".75" transform="rotate(${a} 100 100)"/>`).join("")}
    <circle cx="100" cy="100" r="14" fill="${c}"/>`,
  Conectividad: (c) => `
    <rect x="25" y="120" width="150" height="45" rx="10" fill="${c}"/>
    <line x1="55" y1="120" x2="45" y2="55" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
    <line x1="145" y1="120" x2="155" y2="55" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
    ${[0, 1, 2].map((i) => `<path d="M${70 - i * 18} ${85 - i * 14} Q100 ${55 - i * 24} ${130 + i * 18} ${85 - i * 14}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" opacity="${0.9 - i * 0.25}"/>`).join("")}
    ${[60, 85, 110].map((x) => `<circle cx="${x}" cy="143" r="5" fill="#fff"/>`).join("")}`,
  Computadoras: (c) => `
    <rect x="10" y="30" width="130" height="90" rx="8" fill="${c}"/>
    <rect x="20" y="40" width="110" height="68" rx="4" fill="#fff" opacity=".9"/>
    <rect x="62" y="120" width="26" height="22" fill="${c}"/>
    <rect x="42" y="140" width="66" height="10" rx="4" fill="${c}"/>
    <rect x="148" y="30" width="44" height="130" rx="6" fill="${c}"/>
    <circle cx="170" cy="50" r="5" fill="#fff"/>
    <rect x="156" y="70" width="28" height="4" fill="#fff" opacity=".6"/>`,
  Notebooks: (c) => `
    <rect x="35" y="35" width="130" height="90" rx="8" fill="${c}"/>
    <rect x="45" y="45" width="110" height="70" rx="4" fill="#fff" opacity=".9"/>
    <path d="M15 130 H185 L175 155 H25 Z" fill="${c}"/>
    <rect x="80" y="136" width="40" height="6" rx="3" fill="#fff" opacity=".6"/>`,
  Teclados: (c) => `
    <rect x="8" y="55" width="184" height="95" rx="10" fill="${c}"/>
    ${[0, 1, 2, 3].map((f) => Array.from({ length: 11 }, (_, i) => `<rect x="${18 + i * 15.5}" y="${66 + f * 18}" width="12" height="13" rx="2" fill="#fff" opacity=".85"/>`).join("")).join("")}
    <rect x="50" y="138" width="100" height="6" rx="2" fill="#fff" opacity=".85"/>`,
  Mouse: (c) => `
    <rect x="55" y="20" width="90" height="160" rx="45" fill="${c}"/>
    <line x1="100" y1="22" x2="100" y2="80" stroke="#fff" stroke-width="4" opacity=".8"/>
    <line x1="57" y1="80" x2="143" y2="80" stroke="#fff" stroke-width="4" opacity=".8"/>
    <rect x="94" y="40" width="12" height="24" rx="6" fill="#fff"/>`,
  Auriculares: (c) => `
    <path d="M40 120 V100 A60 60 0 0 1 160 100 V120" fill="none" stroke="${c}" stroke-width="14" stroke-linecap="round"/>
    <rect x="22" y="105" width="42" height="70" rx="16" fill="${c}"/>
    <rect x="136" y="105" width="42" height="70" rx="16" fill="${c}"/>
    <rect x="32" y="118" width="22" height="44" rx="8" fill="#fff" opacity=".5"/>
    <rect x="146" y="118" width="22" height="44" rx="8" fill="#fff" opacity=".5"/>`,
  Perifericos: (c) => `
    <path d="M45 70 H155 C180 70 192 120 185 150 C180 170 160 170 150 155 L135 135 H65 L50 155 C40 170 20 170 15 150 C8 120 20 70 45 70 Z" fill="${c}"/>
    <rect x="45" y="95" width="10" height="34" rx="2" fill="#fff"/>
    <rect x="33" y="107" width="34" height="10" rx="2" fill="#fff"/>
    ${[[150, 98], [165, 112], [135, 112], [150, 126]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#fff"/>`).join("")}`,
  Monitores: (c) => `
    <rect x="10" y="25" width="180" height="115" rx="8" fill="${c}"/>
    <rect x="20" y="35" width="160" height="90" rx="4" fill="#fff" opacity=".9"/>
    <path d="M85 140 H115 L120 165 H80 Z" fill="${c}"/>
    <rect x="55" y="163" width="90" height="10" rx="5" fill="${c}"/>`,
  "Sillas Gamer": (c) => `
    <rect x="60" y="10" width="80" height="105" rx="22" fill="${c}"/>
    <rect x="78" y="22" width="44" height="14" rx="6" fill="#fff" opacity=".7"/>
    <rect x="76" y="75" width="48" height="10" rx="5" fill="#fff" opacity=".5"/>
    <rect x="45" y="112" width="110" height="26" rx="10" fill="${c}"/>
    <rect x="94" y="138" width="12" height="28" fill="${c}"/>
    <path d="M60 182 L100 165 L140 182" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/>
    <circle cx="60" cy="185" r="7" fill="${c}"/><circle cx="140" cy="185" r="7" fill="${c}"/>`,
  Insumos: (c) => `
    <path d="M100 25 L170 60 V140 L100 175 L30 140 V60 Z" fill="${c}"/>
    <path d="M30 60 L100 95 L170 60 M100 95 V175" fill="none" stroke="#fff" stroke-width="5" opacity=".7"/>
    <path d="M65 42 L135 78" stroke="#fff" stroke-width="10" opacity=".45"/>`,
  Accesorios: (c) => `
    <rect x="35" y="80" width="130" height="95" rx="8" fill="${c}"/>
    <rect x="25" y="60" width="150" height="30" rx="6" fill="${c}"/>
    <rect x="92" y="60" width="16" height="115" fill="#fff" opacity=".75"/>
    <path d="M100 60 C 80 25, 50 40, 70 60 Z M100 60 C 120 25, 150 40, 130 60 Z" fill="${c}"/>`,
};

// Corta el nombre en hasta 2 lineas de ~22 caracteres
function lineas(texto: string, max = 22): string[] {
  const palabras = texto.split(/\s+/);
  const res: string[] = [];
  let actual = "";
  for (const p of palabras) {
    if ((actual + " " + p).trim().length > max && actual) {
      res.push(actual);
      actual = p;
    } else actual = (actual + " " + p).trim();
  }
  if (actual) res.push(actual);
  if (res.length > 2) return [res[0], res.slice(1).join(" ").slice(0, max - 1) + "…"];
  return res;
}

export function ilustracion(p: ProductoConImagen): string {
  const [claro, oscuro] = COLORES[p.categoria] ?? COLORES.Accesorios;
  const dibujo = (DIBUJOS[p.categoria] ?? DIBUJOS.Accesorios)(oscuro);
  // El nombre sin la palabra de la categoria al principio ("Teclado", "Mouse"...): ya lo dice el dibujo
  const nombre = p.nombre.replace(/^(Teclado|Mouse|Auriculares|Monitor|Silla|Webcam|Micr[oó]fono|Parlantes?|Router|Combo)\s+/i, "");
  const texto = lineas(nombre);
  const tamano = texto.some((l) => l.length > 18) ? 30 : 34;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="1" stop-color="${claro}"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#fondo)"/>
  <circle cx="300" cy="255" r="190" fill="${claro}" opacity=".8"/>
  <g transform="translate(160 115) scale(1.4)">${dibujo}</g>
  <rect x="32" y="30" width="${Math.max(90, p.marca.length * 15 + 36)}" height="44" rx="22" fill="${oscuro}"/>
  <text x="50" y="59" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="22" fill="#fff">${escapar(p.marca)}</text>
  ${texto
    .map(
      (l, i) =>
        `<text x="300" y="${texto.length === 1 ? 530 : 505 + i * 42}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="${tamano}" fill="#1f2937">${escapar(l)}</text>`,
    )
    .join("\n  ")}
</svg>
`;
}
