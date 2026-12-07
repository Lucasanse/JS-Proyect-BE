// Catalogo extra para la demo: mas de 280 productos, repartidos en TODAS las categorias.
// Los componentes de PC traen sus atributos tecnicos (los que usa el armador para la
// compatibilidad); el resto lleva las especificaciones en la descripcion.
// Cada producto trae tambien su traduccion al ingles (campo "en").
// Las imagenes no van aca: las resuelve prisma/seed/imagenes.ts a partir del nombre.

import { SOCKETS_COOLER, type ComponenteSeed, type ProductoSeed } from "./datos";

const SI = "Si";
const NO = "No";
const siNo = (v: boolean) => (v ? SI : NO);

// ─── Procesadores ────────────────────────────────────────────────────

type Cpu = [
  marca: string,
  nombre: string,
  precio: number,
  stock: number,
  socket: string,
  nucleos: number,
  hilos: number,
  base: number,
  turbo: number,
  cache: number,
  tdp: number,
  igpu: boolean,
  memoria: string,
  cooler: boolean,
  nm: number,
];

const CPUS: Cpu[] = [
  ["AMD", "Ryzen 5 5500", 149000, 22, "AM4", 6, 12, 3.6, 4.2, 16, 65, false, "DDR4", true, 7],
  ["AMD", "Ryzen 5 8500G", 223000, 14, "AM5", 6, 12, 3.5, 5.0, 16, 65, true, "DDR5", true, 4],
  ["AMD", "Ryzen 7 5700X", 273000, 12, "AM4", 8, 16, 3.4, 4.6, 32, 65, false, "DDR4", false, 7],
  ["AMD", "Ryzen 7 5800X3D", 579000, 3, "AM4", 8, 16, 3.4, 4.5, 96, 105, false, "DDR4", false, 7],
  ["AMD", "Ryzen 5 8600G", 273000, 10, "AM5", 6, 12, 4.3, 5.0, 16, 65, true, "DDR5", true, 4],
  ["AMD", "Ryzen 5 9600X", 322000, 9, "AM5", 6, 12, 3.9, 5.4, 32, 65, true, "DDR5", false, 4],
  ["AMD", "Ryzen 7 7700", 380000, 8, "AM5", 8, 16, 3.8, 5.3, 32, 65, true, "DDR5", true, 5],
  ["AMD", "Ryzen 7 9700X", 430000, 6, "AM5", 8, 16, 3.8, 5.5, 32, 65, true, "DDR5", false, 4],
  ["AMD", "Ryzen 7 9800X3D", 744000, 4, "AM5", 8, 16, 4.7, 5.2, 96, 120, true, "DDR5", false, 4],
  ["AMD", "Ryzen 9 7900X", 620000, 5, "AM5", 12, 24, 4.7, 5.6, 64, 170, true, "DDR5", false, 5],
  ["AMD", "Ryzen 9 9950X", 1050000, 2, "AM5", 16, 32, 4.3, 5.7, 64, 170, true, "DDR5", false, 4],
  ["Intel", "Core i3-12100F", 124000, 18, "LGA1700", 4, 8, 3.3, 4.3, 12, 58, false, "DDR4 / DDR5", true, 10],
  ["Intel", "Core i5-12400F", 231000, 20, "LGA1700", 6, 12, 2.5, 4.4, 18, 65, false, "DDR4 / DDR5", true, 10],
  ["Intel", "Core i5-13400", 273000, 9, "LGA1700", 10, 16, 2.5, 4.6, 20, 65, true, "DDR4 / DDR5", true, 10],
  ["Intel", "Core i5-14600KF", 388000, 7, "LGA1700", 14, 20, 3.5, 5.3, 24, 125, false, "DDR4 / DDR5", false, 10],
  ["Intel", "Core i9-14900K", 744000, 0, "LGA1700", 24, 32, 3.2, 6.0, 36, 125, true, "DDR4 / DDR5", false, 10],
  ["Intel", "Core Ultra 7 265KF", 540000, 5, "LGA1851", 20, 20, 3.9, 5.5, 30, 125, false, "DDR5", false, 3],
  ["Intel", "Core Ultra 9 285K", 880000, 3, "LGA1851", 24, 24, 3.7, 5.7, 36, 125, true, "DDR5", false, 3],
  ["AMD", "Ryzen 5 7500F", 240000, 9, "AM5", 6, 12, 3.7, 5.0, 32, 65, false, "DDR5", true, 5],
];

const procesadores = CPUS.map(
  ([marca, nombre, precio, stock, socket, nucleos, hilos, base, turbo, cache, tdp, igpu, memoria, cooler, nm]): ComponenteSeed => ({
    categoria: "Procesadores",
    tipo: "CPU",
    watts: tdp,
    nombre,
    marca,
    precio,
    stock,
    descripcion:
      `Procesador ${marca} ${nombre} de ${nucleos} núcleos y ${hilos} hilos, hasta ${turbo} GHz, ` +
      `socket ${socket} y ${cache} MB de caché L3. ` +
      (igpu ? "Incluye gráficos integrados." : "Requiere placa de video dedicada.") +
      (cooler ? " Trae cooler en la caja." : ""),
    en: {
      nombre: `${marca} ${nombre} Processor`,
      descripcion:
        `${nucleos}-core, ${hilos}-thread ${marca} processor, up to ${turbo} GHz, ` +
        `${socket} socket and ${cache} MB of L3 cache. ` +
        (igpu ? "Integrated graphics included." : "Requires a dedicated graphics card.") +
        (cooler ? " Boxed cooler included." : ""),
    },
    valores: {
      Socket: socket,
      Nucleos: String(nucleos),
      Hilos: String(hilos),
      Frecuencia: String(base),
      "Frecuencia turbo": String(turbo),
      "Cache L3": String(cache),
      TDP: String(tdp),
      "Graficos integrados": siNo(igpu),
      "Memoria soportada": memoria,
      "Cooler incluido": siNo(cooler),
      Litografia: String(nm),
    },
  }),
);

// ─── Placas de video ─────────────────────────────────────────────────

type Gpu = [
  marca: string,
  nombre: string,
  precio: number,
  stock: number,
  chip: string,
  memoria: number,
  tipoMemoria: string,
  bus: number,
  boost: number,
  interfaz: string,
  conectores: string,
  fuente: number,
  largo: number,
  salidas: string,
  watts: number,
];

const DP3_HDMI1 = "3x DisplayPort, 1x HDMI";
const DP2_HDMI2 = "2x DisplayPort, 2x HDMI";
const C8 = "1x 8 pines";
const C8x2 = "2x 8 pines";
const C16 = "1x 16 pines (12V-2x6)";

const GPUS: Gpu[] = [
  ["Gigabyte", "GeForce RTX 3050 WindForce OC V2 6GB", 413000, 14, "GeForce RTX 3050", 6, "GDDR6", 96, 1477, "PCIe 4.0 x8", "Sin conector externo", 300, 191, DP2_HDMI2, 70],
  ["ASUS", "Dual GeForce RTX 3060 V2 OC 12GB", 744000, 10, "GeForce RTX 3060", 12, "GDDR6", 192, 1867, "PCIe 4.0 x16", C8, 550, 200, DP3_HDMI1, 170],
  ["MSI", "GeForce RTX 4060 Ventus 2X Black 8GB", 678000, 9, "GeForce RTX 4060", 8, "GDDR6", 128, 2460, "PCIe 4.0 x8", C8, 550, 199, DP3_HDMI1, 115],
  ["Gigabyte", "GeForce RTX 4060 Ti Gaming OC 8GB", 785000, 6, "GeForce RTX 4060 Ti", 8, "GDDR6", 128, 2595, "PCIe 4.0 x8", C8, 550, 281, DP2_HDMI2, 160],
  ["Zotac", "Gaming GeForce RTX 5060 Twin Edge 8GB", 727000, 11, "GeForce RTX 5060", 8, "GDDR7", 128, 2497, "PCIe 5.0 x8", C8, 550, 220, DP3_HDMI1, 145],
  ["ASUS", "Prime GeForce RTX 5060 Ti 8GB", 810000, 7, "GeForce RTX 5060 Ti", 8, "GDDR7", 128, 2602, "PCIe 5.0 x8", C8, 600, 268, DP3_HDMI1, 180],
  ["Gigabyte", "GeForce RTX 5070 Windforce OC 12GB", 1322000, 8, "GeForce RTX 5070", 12, "GDDR7", 192, 2557, "PCIe 5.0 x16", C16, 650, 261, DP3_HDMI1, 250],
  ["ASUS", "TUF Gaming GeForce RTX 5070 Ti 16GB", 2149000, 4, "GeForce RTX 5070 Ti", 16, "GDDR7", 256, 2610, "PCIe 5.0 x16", C16, 750, 348, DP3_HDMI1, 300],
  ["MSI", "GeForce RTX 5080 Ventus 3X OC 16GB", 2727000, 3, "GeForce RTX 5080", 16, "GDDR7", 256, 2655, "PCIe 5.0 x16", C16, 850, 338, DP3_HDMI1, 360],
  ["PNY", "GeForce RTX 5070 Triple Fan OC 12GB", 1306000, 0, "GeForce RTX 5070", 12, "GDDR7", 192, 2542, "PCIe 5.0 x16", C16, 650, 329, DP3_HDMI1, 250],
  ["Inno3D", "GeForce RTX 4070 Ti Super X3 16GB", 1736000, 2, "GeForce RTX 4070 Ti Super", 16, "GDDR6X", 256, 2610, "PCIe 4.0 x16", C16, 700, 305, DP3_HDMI1, 285],
  ["ASUS", "Dual Radeon RX 6600 V3 8GB", 455000, 12, "Radeon RX 6600", 8, "GDDR6", 128, 2491, "PCIe 4.0 x8", C8, 500, 243, DP3_HDMI1, 132],
  ["ASUS", "Dual Radeon RX 7600 EVO OC 8GB", 579000, 6, "Radeon RX 7600", 8, "GDDR6", 128, 2715, "PCIe 4.0 x8", C8, 550, 243, DP3_HDMI1, 165],
  ["PowerColor", "Reaper Radeon RX 9070 GRE 12GB", 992000, 5, "Radeon RX 9070 GRE", 12, "GDDR6", 192, 2790, "PCIe 5.0 x16", C8x2, 650, 304, DP3_HDMI1, 220],
  ["Sapphire", "Nitro+ Radeon RX 9070 XT 16GB", 1570000, 3, "Radeon RX 9070 XT", 16, "GDDR6", 256, 3060, "PCIe 5.0 x16", C16, 850, 320, DP2_HDMI2, 340],
  ["Sapphire", "Pulse Radeon RX 9060 XT Gaming OC 16GB", 826000, 9, "Radeon RX 9060 XT", 16, "GDDR6", 128, 3290, "PCIe 5.0 x16", C8, 550, 240, DP2_HDMI2, 180],
  ["Sapphire", "Pulse Radeon RX 9070 XT 16GB", 1405000, 5, "Radeon RX 9070 XT", 16, "GDDR6", 256, 2970, "PCIe 5.0 x16", C8x2, 750, 320, DP3_HDMI1, 304],
  ["XFX", "Swift Radeon RX 9070 XT Triple Fan 16GB", 1388000, 3, "Radeon RX 9070 XT", 16, "GDDR6", 256, 2970, "PCIe 5.0 x16", C8x2, 750, 335, DP3_HDMI1, 304],
  ["MAXSUN", "Intel Arc B580 Milestone 12GB", 537000, 8, "Arc B580", 12, "GDDR6", 192, 2740, "PCIe 4.0 x8", C8, 550, 287, DP3_HDMI1, 190],
];

const placasDeVideo = GPUS.map(
  ([marca, nombre, precio, stock, chip, memoria, tipoMemoria, bus, boost, interfaz, conectores, fuente, largo, salidas, watts]): ComponenteSeed => {
    const resolucion = watts >= 280 ? "4K" : watts >= 200 ? "1440p" : "1080p";
    const resolucionEn = resolucion;
    return {
      categoria: "Placas de Video",
      tipo: "GPU",
      watts,
      nombre,
      marca,
      precio,
      stock,
      descripcion:
        `Placa de video ${marca} con chip ${chip} y ${memoria} GB ${tipoMemoria} (bus de ${bus} bits). ` +
        `Pensada para jugar en ${resolucion}. Mide ${largo} mm; fuente recomendada de ${fuente} W.`,
      en: {
        nombre: `${marca} ${nombre} Graphics Card`,
        descripcion:
          `${marca} graphics card with the ${chip} chip and ${memoria} GB of ${tipoMemoria} (${bus}-bit bus). ` +
          `Built for ${resolucionEn} gaming. ${largo} mm long; ${fuente} W power supply recommended.`,
      },
      valores: {
        Memoria: String(memoria),
        "Tipo de memoria": tipoMemoria,
        "Chip grafico": chip,
        "Bus de memoria": String(bus),
        "Frecuencia boost": String(boost),
        Interfaz: interfaz,
        "Conectores de energia": conectores,
        "Fuente recomendada": String(fuente),
        Largo: String(largo),
        "Salidas de video": salidas,
      },
    };
  },
);

// ─── Memorias RAM ────────────────────────────────────────────────────

type Ram = [
  marca: string,
  nombre: string,
  precio: number,
  stock: number,
  capacidad: number,
  tipo: "DDR4" | "DDR5",
  frecuencia: number,
  modulos: number,
  cl: number,
  voltaje: number,
  formato: "DIMM" | "SO-DIMM",
  rgb: string,
];

const RAMS: Ram[] = [
  ["Kingston", "Fury Beast 8GB DDR4 3200", 172000, 40, 8, "DDR4", 3200, 1, 16, 1.35, "DIMM", NO],
  ["Corsair", "Dominator Platinum RGB 32GB (4x8GB) DDR4 3200", 860000, 4, 32, "DDR4", 3200, 4, 16, 1.35, "DIMM", "RGB"],
  ["Kingston", "Fury Beast 32GB (2x16GB) DDR5 6000", 1222000, 14, 32, "DDR5", 6000, 2, 36, 1.35, "DIMM", NO],
  ["Corsair", "Vengeance RGB 32GB (2x16GB) DDR5 6400", 1403000, 8, 32, "DDR5", 6400, 2, 32, 1.4, "DIMM", "RGB"],
  ["Corsair", "Vengeance LPX 32GB (2x16GB) DDR4 3200", 588000, 16, 32, "DDR4", 3200, 2, 16, 1.35, "DIMM", NO],
  ["Corsair", "Dominator Titanium 64GB (2x32GB) DDR5 6600", 2896000, 2, 64, "DDR5", 6600, 2, 32, 1.4, "DIMM", "RGB"],
  ["Corsair", "Vengeance 48GB (2x24GB) DDR5 6000 White", 1810000, 5, 48, "DDR5", 6000, 2, 30, 1.4, "DIMM", NO],
  ["Corsair", "Vengeance LPX 16GB (2x8GB) DDR4 3200", 344000, 18, 16, "DDR4", 3200, 2, 16, 1.35, "DIMM", NO],
  ["Corsair", "Vengeance RGB 16GB (2x8GB) DDR5 5200", 561000, 0, 16, "DDR5", 5200, 2, 40, 1.25, "DIMM", "RGB"],
  ["TeamGroup", "T-Force Delta RGB 32GB (2x16GB) DDR5 6000", 1267000, 9, 32, "DDR5", 6000, 2, 38, 1.35, "DIMM", "ARGB"],
  ["ADATA", "Premier 16GB DDR4 3200", 253000, 25, 16, "DDR4", 3200, 1, 22, 1.2, "DIMM", NO],
  ["Crucial", "Pro 16GB DDR5 6000 White", 471000, 11, 16, "DDR5", 6000, 1, 36, 1.35, "DIMM", NO],
  ["Crucial", "8GB DDR4 3200 SO-DIMM", 118000, 30, 8, "DDR4", 3200, 1, 22, 1.2, "SO-DIMM", NO],
  ["ADATA", "Premier 8GB DDR5 5600 SO-DIMM", 226000, 15, 8, "DDR5", 5600, 1, 46, 1.1, "SO-DIMM", NO],
  ["Kingston", "Fury Impact 16GB DDR4 3200 SO-DIMM", 308000, 12, 16, "DDR4", 3200, 1, 20, 1.2, "SO-DIMM", NO],
  ["ADATA", "16GB DDR4 3200 SO-DIMM", 258000, 7, 16, "DDR4", 3200, 1, 22, 1.2, "SO-DIMM", NO],
  ["ADATA", "Premier 32GB DDR5 5600", 860000, 5, 32, "DDR5", 5600, 1, 46, 1.1, "DIMM", NO],
];

const memoriasRam = RAMS.map(
  ([marca, nombre, precio, stock, capacidad, tipo, frecuencia, modulos, cl, voltaje, formato, rgb]): ComponenteSeed => {
    const kit = modulos > 1 ? `Kit de ${modulos} módulos` : "Módulo";
    const kitEn = modulos > 1 ? `Kit of ${modulos} modules` : "Single module";
    const uso = formato === "SO-DIMM" ? "para notebooks y mini PC" : "para PC de escritorio";
    const usoEn = formato === "SO-DIMM" ? "for laptops and mini PCs" : "for desktop PCs";
    return {
      categoria: "Memorias RAM",
      tipo: "RAM",
      watts: 4 * modulos,
      nombre,
      marca,
      precio,
      stock,
      descripcion:
        `${kit} ${tipo} ${formato} ${uso}: ${capacidad} GB a ${frecuencia} MHz, CL${cl}.` +
        (rgb !== NO ? ` Con iluminación ${rgb}.` : ""),
      en: {
        nombre: `${marca} ${nombre} Memory`,
        descripcion:
          `${kitEn} of ${tipo} ${formato} ${usoEn}: ${capacidad} GB at ${frecuencia} MHz, CL${cl}.` +
          (rgb !== NO ? ` ${rgb} lighting.` : ""),
      },
      valores: {
        Capacidad: String(capacidad),
        Tipo: tipo,
        Frecuencia: String(frecuencia),
        Modulos: String(modulos),
        "Latencia CAS": String(cl),
        Voltaje: String(voltaje),
        Formato: formato,
        RGB: rgb,
      },
    };
  },
);

// ─── Motherboards ────────────────────────────────────────────────────

type Mobo = [
  marca: string,
  nombre: string,
  precio: number,
  stock: number,
  socket: string,
  ram: "DDR4" | "DDR5",
  formato: string,
  chipset: string,
  slots: number,
  maxGb: number,
  m2: number,
  sata: number,
  pcie: string,
  wifi: string,
  bluetooth: boolean,
];

const MOBOS: Mobo[] = [
  ["Gigabyte", "A520I AC", 120000, 6, "AM4", "DDR4", "Mini-ITX", "A520", 2, 64, 1, 4, "PCIe 3.0 x16", "WiFi 5", true],
  ["MSI", "B550M PRO-VDH WiFi", 140000, 9, "AM4", "DDR4", "mATX", "B550", 4, 128, 2, 4, "PCIe 4.0 x16", "WiFi 5", true],
  ["Gigabyte", "B550 Eagle WiFi6", 165000, 6, "AM4", "DDR4", "ATX", "B550", 4, 128, 2, 4, "PCIe 4.0 x16", "WiFi 6", true],
  ["Gigabyte", "B650M Gaming WiFi", 190000, 12, "AM5", "DDR5", "mATX", "B650", 2, 96, 2, 4, "PCIe 4.0 x16", "WiFi 6", true],
  ["MSI", "B650M Gaming Plus WiFi", 215000, 8, "AM5", "DDR5", "mATX", "B650", 4, 192, 2, 4, "PCIe 4.0 x16", "WiFi 6E", true],
  ["MSI", "MAG B650 Tomahawk WiFi", 290000, 6, "AM5", "DDR5", "ATX", "B650", 4, 192, 3, 6, "PCIe 4.0 x16", "WiFi 6E", true],
  ["ASUS", "ROG Strix X870E-E Gaming WiFi", 780000, 2, "AM5", "DDR5", "ATX", "X870E", 4, 256, 5, 4, "PCIe 5.0 x16", "WiFi 7", true],
  ["Gigabyte", "X870 Aorus Elite WiFi7", 450000, 4, "AM5", "DDR5", "ATX", "X870", 4, 256, 4, 4, "PCIe 5.0 x16", "WiFi 7", true],
  ["MSI", "MPG B650I Edge WiFi", 360000, 3, "AM5", "DDR5", "Mini-ITX", "B650", 2, 96, 2, 4, "PCIe 4.0 x16", "WiFi 6E", true],
  ["Gigabyte", "H610M D3H WiFi DDR4", 120000, 14, "LGA1700", "DDR4", "mATX", "H610", 2, 64, 2, 4, "PCIe 4.0 x16", "WiFi 5", true],
  ["MSI", "PRO B760M-A WiFi DDR4", 185000, 10, "LGA1700", "DDR4", "mATX", "B760", 4, 128, 2, 4, "PCIe 4.0 x16", "WiFi 6E", true],
  ["MSI", "MAG B760 Tomahawk WiFi DDR5", 280000, 5, "LGA1700", "DDR5", "ATX", "B760", 4, 192, 3, 4, "PCIe 4.0 x16", "WiFi 6E", true],
  ["Gigabyte", "Z790 Eagle AX", 300000, 0, "LGA1700", "DDR5", "ATX", "Z790", 4, 192, 4, 6, "PCIe 5.0 x16", "WiFi 6E", true],
  ["MSI", "MAG Z890 Tomahawk WiFi", 520000, 3, "LGA1851", "DDR5", "ATX", "Z890", 4, 256, 4, 4, "PCIe 5.0 x16", "WiFi 7", true],
  ["Gigabyte", "B860M DS3H WiFi6E", 220000, 7, "LGA1851", "DDR5", "mATX", "B860", 4, 256, 2, 4, "PCIe 5.0 x16", "WiFi 6E", true],
  ["MSI", "PRO H610M-S WiFi DDR4", 105000, 9, "LGA1700", "DDR4", "mATX", "H610", 2, 64, 1, 4, "PCIe 4.0 x16", "WiFi 6", true],
];

const motherboards = MOBOS.map(
  ([marca, nombre, precio, stock, socket, ram, formato, chipset, slots, maxGb, m2, sata, pcie, wifi, bluetooth]): ComponenteSeed => ({
    categoria: "Motherboards",
    tipo: "Motherboard",
    watts: formato === "Mini-ITX" ? 40 : 50,
    nombre,
    marca,
    precio,
    stock,
    descripcion:
      `Motherboard ${formato} con chipset ${chipset} para procesadores ${socket}. ` +
      `${slots} slots ${ram} (hasta ${maxGb} GB), ${m2} ranura${m2 > 1 ? "s" : ""} M.2 y ${sata} puertos SATA.` +
      (wifi !== NO ? ` Con ${wifi}${bluetooth ? " y Bluetooth" : ""}.` : ""),
    en: {
      nombre: `${marca} ${nombre} Motherboard`,
      descripcion:
        `${formato} motherboard with the ${chipset} chipset for ${socket} processors. ` +
        `${slots} ${ram} slots (up to ${maxGb} GB), ${m2} M.2 slot${m2 > 1 ? "s" : ""} and ${sata} SATA ports.` +
        (wifi !== NO ? ` Includes ${wifi}${bluetooth ? " and Bluetooth" : ""}.` : ""),
    },
    valores: {
      Socket: socket,
      "Tipo de RAM": ram,
      Formato: formato,
      Chipset: chipset,
      "Slots de memoria": String(slots),
      "Memoria maxima": String(maxGb),
      "Ranuras M.2": String(m2),
      "Puertos SATA": String(sata),
      "PCIe principal": pcie,
      WiFi: wifi,
      Bluetooth: siNo(bluetooth),
    },
  }),
);

// ─── Fuentes ─────────────────────────────────────────────────────────

type Psu = [
  marca: string,
  nombre: string,
  precio: number,
  stock: number,
  potencia: number,
  certificacion: string,
  modular: string,
  formato: string,
  atx3: boolean,
  largo: number,
];

const PSUS: Psu[] = [
  ["Thermaltake", "Smart BX3 Pro SE 750W", 85000, 20, 750, "80 Plus Bronze", NO, "ATX", true, 140],
  ["Gigabyte", "P650G", 95000, 14, 650, "80 Plus Gold", NO, "ATX", true, 140],
  ["Corsair", "CX750", 100000, 12, 750, "80 Plus Bronze", NO, "ATX", false, 140],
  ["DeepCool", "PK750D V2", 110000, 16, 750, "80 Plus Gold", NO, "ATX", true, 150],
  ["Cooler Master", "MWE Gold V3 750W", 125000, 8, 750, "80 Plus Gold", NO, "ATX", true, 140],
  ["Seasonic", "Core GX 750", 150000, 6, 750, "80 Plus Gold", "Full modular", "ATX", true, 140],
  ["Seasonic", "Focus GX 850 ATX 3.1", 190000, 5, 850, "80 Plus Gold", "Full modular", "ATX", true, 140],
  ["MSI", "MAG A750GL PCIE5", 135000, 9, 750, "80 Plus Gold", "Full modular", "ATX", true, 140],
  ["MSI", "MPG A1000G PCIE5", 250000, 3, 1000, "80 Plus Gold", "Full modular", "ATX", true, 150],
  ["Corsair", "RM850x", 200000, 7, 850, "80 Plus Gold", "Full modular", "ATX", true, 160],
  ["Corsair", "HX1200i", 380000, 0, 1200, "80 Plus Platinum", "Full modular", "ATX", true, 180],
  ["Gigabyte", "UD750GM PG5 V2", 140000, 6, 750, "80 Plus Gold", "Full modular", "ATX", true, 140],
  ["Cooler Master", "V SFX Gold 850W", 230000, 3, 850, "80 Plus Gold", "Full modular", "SFX", true, 100],
  ["Lian Li", "SP750", 180000, 4, 750, "80 Plus Gold", "Full modular", "SFX", true, 100],
  ["Thermaltake", "Toughpower GF A3 1050W", 270000, 2, 1050, "80 Plus Gold", "Full modular", "ATX", true, 160],
];

const fuentes = PSUS.map(
  ([marca, nombre, precio, stock, potencia, certificacion, modular, formato, atx3, largo]): ComponenteSeed => ({
    categoria: "Fuentes",
    tipo: "Fuente",
    watts: 0,
    nombre,
    marca,
    precio,
    stock,
    descripcion:
      `Fuente ${formato} de ${potencia} W con certificación ${certificacion}` +
      (modular !== NO ? `, ${modular.toLowerCase()}` : ", cableado fijo") +
      (atx3 ? ". Compatible ATX 3.x con conector 12V-2x6 para placas de video nuevas." : ".") +
      ` Mide ${largo} mm de largo.`,
    en: {
      nombre: `${marca} ${nombre} Power Supply`,
      descripcion:
        `${potencia} W ${formato} power supply, ${certificacion} certified` +
        (modular !== NO ? `, ${modular === "Full modular" ? "fully modular" : "semi modular"}` : ", fixed cables") +
        (atx3 ? ". ATX 3.x with a 12V-2x6 connector for new graphics cards." : ".") +
        ` ${largo} mm long.`,
    },
    valores: {
      Potencia: String(potencia),
      Certificacion: certificacion,
      Modular: modular,
      Formato: formato,
      "ATX 3.x (conector 12V-2x6)": siNo(atx3),
      "PFC activo": SI,
      Largo: String(largo),
    },
  }),
);

// ─── Almacenamiento ──────────────────────────────────────────────────

type Disco = [
  marca: string,
  nombre: string,
  precio: number,
  stock: number,
  capacidad: number,
  tipo: "NVMe" | "SSD SATA" | "HDD",
  interfaz: string,
  lectura: number,
  escritura: number,
  extra: number, // TBW en los SSD, RPM en los HDD
];

const DISCOS: Disco[] = [
  ["Samsung", "990 PRO 2TB", 702000, 6, 2000, "NVMe", "PCIe 4.0 x4", 7450, 6900, 1200],
  ["Samsung", "870 EVO 500GB", 149000, 12, 500, "SSD SATA", "SATA III", 560, 530, 300],
  ["Samsung", "990 EVO Plus 4TB", 1240000, 2, 4000, "NVMe", "PCIe 4.0 x4", 7250, 6300, 2400],
  ["Kingston", "NV3 1TB NVMe", 240000, 25, 1000, "NVMe", "PCIe 4.0 x4", 6000, 4000, 320],
  ["Kingston", "A400 480GB", 79000, 30, 480, "SSD SATA", "SATA III", 500, 450, 160],
  ["Kingston", "KC3000 2TB", 645000, 5, 2000, "NVMe", "PCIe 4.0 x4", 7000, 7000, 1600],
  ["Crucial", "P310 1TB", 240000, 14, 1000, "NVMe", "PCIe 4.0 x4", 7100, 6000, 220],
  ["Western Digital", "WD Black SN850X 2TB", 678000, 4, 2000, "NVMe", "PCIe 4.0 x4", 7300, 6600, 1200],
  ["Western Digital", "WD Blue 1TB 7200 RPM", 132000, 10, 1000, "HDD", "SATA III", 150, 150, 7200],
  ["Seagate", "IronWolf 4TB NAS", 397000, 3, 4000, "HDD", "SATA III", 180, 180, 5400],
  ["Seagate", "IronWolf Pro 6TB", 702000, 0, 6000, "HDD", "SATA III", 255, 255, 7200],
  ["Crucial", "P310 500GB", 157000, 18, 500, "NVMe", "PCIe 4.0 x4", 6600, 5000, 110],
  ["Crucial", "T705 2TB", 909000, 2, 2000, "NVMe", "PCIe 5.0 x4", 14500, 12700, 1200],
  ["Crucial", "BX500 1TB", 207000, 15, 1000, "SSD SATA", "SATA III", 540, 500, 360],
  ["ADATA", "Legend 860 1TB", 231000, 9, 1000, "NVMe", "PCIe 4.0 x4", 6000, 5000, 600],
  ["Lexar", "NM790 2TB", 512000, 6, 2000, "NVMe", "PCIe 4.0 x4", 7400, 6500, 1500],
];

const FORMATO_DISCO = { NVMe: "M.2 2280", "SSD SATA": '2.5"', HDD: '3.5"' } as const;
const capacidadTexto = (gb: number) => (gb >= 1000 ? `${gb / 1000} TB` : `${gb} GB`);

const almacenamiento = DISCOS.map(
  ([marca, nombre, precio, stock, capacidad, tipo, interfaz, lectura, escritura, extra]): ComponenteSeed => {
    const formato = FORMATO_DISCO[tipo];
    const cap = capacidadTexto(capacidad);
    const esHdd = tipo === "HDD";
    const queEs = esHdd ? "Disco rígido" : tipo === "NVMe" ? "Disco sólido NVMe" : "Disco sólido SATA";
    const queEsEn = esHdd ? "Hard drive" : tipo === "NVMe" ? "NVMe solid state drive" : "SATA solid state drive";
    return {
      categoria: "Almacenamiento",
      tipo: "Almacenamiento",
      watts: esHdd ? 6 : tipo === "NVMe" ? 7 : 3,
      nombre,
      marca,
      precio,
      stock,
      descripcion:
        `${queEs} de ${cap}, formato ${formato} (${interfaz}). ` +
        (esHdd
          ? `${extra} RPM, ideal para guardar fotos, videos y backups.`
          : `Lectura de hasta ${lectura} MB/s y escritura de ${escritura} MB/s.`),
      en: {
        nombre: `${marca} ${nombre} ${esHdd ? "Hard Drive" : "SSD"}`,
        descripcion:
          `${cap} ${queEsEn}, ${formato} form factor (${interfaz}). ` +
          (esHdd
            ? `${extra} RPM, great for photos, videos and backups.`
            : `Up to ${lectura} MB/s read and ${escritura} MB/s write.`),
      },
      valores: {
        Capacidad: String(capacidad),
        Tipo: tipo,
        Formato: formato,
        Interfaz: interfaz,
        "Lectura secuencial": String(lectura),
        "Escritura secuencial": String(escritura),
        ...(esHdd ? { RPM: String(extra) } : { TBW: String(extra) }),
      },
    };
  },
);

// ─── Gabinetes ───────────────────────────────────────────────────────

type Gabinete = [
  marca: string,
  nombre: string,
  precio: number,
  stock: number,
  formato: string,
  mothers: string,
  gpuMax: number,
  coolerMax: number,
  ventiladores: number,
  radiador: number,
  panel: string,
  fuenteIncluida: boolean,
  color: "Negro" | "Blanco",
  fuentes: string,
  fuenteMax: number,
];

const EATX = "E-ATX / ATX / mATX / Mini-ITX";
const ATX = "ATX / mATX / Mini-ITX";
const MATX = "mATX / Mini-ITX";

const GABINETES: Gabinete[] = [
  ["Corsair", "4000D Airflow", 160000, 8, "Mid Tower", EATX, 360, 170, 2, 360, "Vidrio templado", false, "Negro", "ATX", 180],
  ["NZXT", "H9 Flow", 230000, 4, "Mid Tower", EATX, 435, 165, 4, 360, "Vidrio templado", false, "Blanco", "ATX", 200],
  ["Lian Li", "O11 Dynamic EVO", 250000, 3, "Mid Tower", EATX, 426, 167, 0, 360, "Vidrio templado", false, "Negro", "ATX", 220],
  ["Lian Li", "A3-mATX", 110000, 7, "Mini Tower", MATX, 415, 165, 0, 360, "Vidrio templado", false, "Negro", "ATX / SFX / SFX-L", 160],
  ["Thermaltake", "S100 TG Micro-ATX", 70000, 10, "Mini Tower", MATX, 330, 155, 1, 240, "Vidrio templado", false, "Negro", "ATX", 180],
  ["Thermaltake", "Versa H18", 60000, 12, "Mini Tower", MATX, 350, 155, 1, 240, "Vidrio templado", false, "Negro", "ATX", 180],
  ["DeepCool", "CH560 Digital", 150000, 5, "Mid Tower", EATX, 380, 175, 4, 360, "Vidrio templado", false, "Negro", "ATX", 180],
  ["Montech", "King 65 Pro", 150000, 6, "Mid Tower", ATX, 420, 175, 6, 360, "Vidrio templado", false, "Negro", "ATX", 200],
  ["Fractal Design", "Pop 2 Air RGB", 120000, 0, "Mid Tower", ATX, 405, 170, 3, 280, "Vidrio templado", false, "Blanco", "ATX", 200],
  ["Phanteks", "NV5S", 160000, 4, "Mid Tower", EATX, 400, 175, 0, 360, "Vidrio templado", false, "Blanco", "ATX", 200],
  ["Fractal Design", "Ridge Mini ITX", 170000, 3, "Mini-ITX", "Mini-ITX", 335, 70, 2, 0, "Malla", false, "Negro", "SFX / SFX-L", 130],
  ["Cooler Master", "MasterBox MB600L V2 con fuente 500W", 95000, 15, "Mid Tower", ATX, 400, 165, 1, 240, "Acrilico", true, "Negro", "ATX", 160],
];

const gabinetes = GABINETES.map(
  ([marca, nombre, precio, stock, formato, mothers, gpuMax, coolerMax, ventiladores, radiador, panel, fuenteIncluida, color, fuentesSop, fuenteMax]): ComponenteSeed => ({
    categoria: "Gabinetes",
    tipo: "Gabinete",
    watts: 0,
    nombre,
    marca,
    precio,
    stock,
    descripcion:
      `Gabinete ${formato} ${color.toLowerCase()} con panel de ${panel.toLowerCase()}. ` +
      `Admite motherboards ${mothers}, placas de video de hasta ${gpuMax} mm y coolers de hasta ${coolerMax} mm. ` +
      (ventiladores > 0 ? `Trae ${ventiladores} ventilador${ventiladores > 1 ? "es" : ""}.` : "Sin ventiladores incluidos.") +
      (fuenteIncluida ? " Incluye fuente." : ""),
    en: {
      nombre: `${marca} ${nombre} Case`,
      descripcion:
        `${color === "Negro" ? "Black" : "White"} ${formato} case. ` +
        `Fits ${mothers} motherboards, graphics cards up to ${gpuMax} mm and coolers up to ${coolerMax} mm. ` +
        (ventiladores > 0 ? `${ventiladores} fan${ventiladores > 1 ? "s" : ""} included.` : "No fans included.") +
        (fuenteIncluida ? " Power supply included." : ""),
    },
    valores: {
      Formato: formato,
      "Motherboards soportadas": mothers,
      "Largo maximo de GPU": String(gpuMax),
      "Altura maxima de cooler": String(coolerMax),
      "Ventiladores incluidos": String(ventiladores),
      "Radiador maximo": String(radiador),
      "Panel lateral": panel,
      "Fuente incluida": siNo(fuenteIncluida),
      Color: color,
      "Fuentes soportadas": fuentesSop,
      "Largo maximo de fuente": String(fuenteMax),
    },
  }),
);

// ─── Refrigeracion ───────────────────────────────────────────────────

const [SOCKETS_TODOS, SOCKETS_SIN_1851] = SOCKETS_COOLER;

type CoolerAire = [marca: string, nombre: string, precio: number, stock: number, sockets: string, altura: number, tdp: number, ventilador: number, ruido: number, rgb: string];
const COOLERS: CoolerAire[] = [
  ["Cooler Master", "Hyper 212 Flow Full Black", 45000, 14, SOCKETS_TODOS, 154, 200, 120, 27, NO],
  ["Thermalright", "Peerless Assassin 120 SE", 55000, 10, SOCKETS_TODOS, 155, 245, 120, 26, NO],
  ["DeepCool", "AK620 Digital", 95000, 4, SOCKETS_TODOS, 162, 260, 120, 28, "ARGB"],
  ["Noctua", "NH-D15S chromax.black", 180000, 2, SOCKETS_TODOS, 160, 220, 140, 25, NO],
  ["Arctic", "Freezer 36", 45000, 7, SOCKETS_TODOS, 159, 200, 120, 25, NO],
  ["ID-Cooling", "SE-224-XTS", 30000, 20, SOCKETS_TODOS, 154, 220, 120, 29, NO],
  ["Thermalright", "Phantom Spirit 120 SE ARGB", 60000, 0, SOCKETS_TODOS, 157, 265, 120, 26, "ARGB"],
];

type Aio = [marca: string, nombre: string, precio: number, stock: number, radiador: number, ventiladores: number, tdp: number, lcd: boolean, rgb: string];
const AIOS: Aio[] = [
  ["Corsair", "Nautilus 240 RS ARGB", 120000, 6, 240, 2, 250, false, "ARGB"],
  ["NZXT", "Kraken Core 240 RGB", 160000, 3, 240, 2, 260, false, "RGB"],
  ["DeepCool", "LS720S Zero Dark Pro", 170000, 5, 360, 3, 300, false, "ARGB"],
  ["Lian Li", "Galahad II Trinity 360", 220000, 3, 360, 3, 300, false, "ARGB"],
  ["ASUS", "ROG Ryujin III 360 ARGB", 420000, 1, 360, 3, 350, true, "ARGB"],
];

type Fan = [marca: string, nombre: string, precio: number, stock: number, diametro: number, unidades: number, rpm: number, cfm: number, ruido: number, rgb: string];
const FANS: Fan[] = [
  ["Arctic", "P14 PWM PST", 12000, 30, 140, 1, 1700, 73, 24, NO],
  ["Lian Li", "Uni Fan SL-Infinity 120 Pack x3", 120000, 4, 120, 3, 2100, 61, 29, "ARGB"],
  ["Corsair", "iCUE RX120 RGB Pack x3", 90000, 5, 120, 3, 2100, 74, 31, "RGB"],
  ["Noctua", "NF-A12x25 PWM", 45000, 8, 120, 1, 2000, 60, 23, NO],
  ["Arctic", "P14 PRO A-RGB Pack x3", 55000, 6, 140, 3, 2400, 92, 33, "ARGB"],
  ["NZXT", "F120 RGB Duo Pack x3", 75000, 12, 120, 3, 1800, 49, 29, "RGB"],
];

const refrigeracion: ComponenteSeed[] = [
  ...COOLERS.map(([marca, nombre, precio, stock, sockets, altura, tdp, ventilador, ruido, rgb]): ComponenteSeed => ({
    categoria: "Refrigeracion",
    tipo: "Cooler CPU",
    watts: 3,
    nombre,
    marca,
    precio,
    stock,
    descripcion:
      `Cooler por aire con ventilador de ${ventilador} mm, disipa hasta ${tdp} W. ` +
      `Mide ${altura} mm de alto y es compatible con ${sockets}.` +
      (rgb !== NO ? ` Iluminación ${rgb}.` : ""),
    en: {
      nombre: `${marca} ${nombre} CPU Cooler`,
      descripcion:
        `Air cooler with a ${ventilador} mm fan, handles up to ${tdp} W. ` +
        `${altura} mm tall, compatible with ${sockets}.` +
        (rgb !== NO ? ` ${rgb} lighting.` : ""),
    },
    valores: {
      "Sockets compatibles": sockets,
      Altura: String(altura),
      "TDP soportado": String(tdp),
      Ventilador: String(ventilador),
      "Ruido maximo": String(ruido),
      RGB: rgb,
    },
  })),
  ...AIOS.map(([marca, nombre, precio, stock, radiador, ventiladores, tdp, lcd, rgb]): ComponenteSeed => ({
    categoria: "Refrigeracion",
    tipo: "Refrigeracion liquida",
    watts: 4 * ventiladores + 3,
    nombre,
    marca,
    precio,
    stock,
    descripcion:
      `Refrigeración líquida AIO con radiador de ${radiador} mm y ${ventiladores} ventiladores, ` +
      `para procesadores de hasta ${tdp} W.` +
      (lcd ? " La bomba tiene pantalla LCD personalizable." : "") +
      ` Iluminación ${rgb}.`,
    en: {
      nombre: `${marca} ${nombre} Liquid Cooler`,
      descripcion:
        `AIO liquid cooler with a ${radiador} mm radiator and ${ventiladores} fans, ` +
        `for processors up to ${tdp} W.` +
        (lcd ? " Pump with a customizable LCD screen." : "") +
        ` ${rgb} lighting.`,
    },
    valores: {
      Radiador: String(radiador),
      "Sockets compatibles": SOCKETS_TODOS,
      Ventiladores: String(ventiladores),
      "TDP soportado": String(tdp),
      "Pantalla LCD": siNo(lcd),
      RGB: rgb,
    },
  })),
  ...FANS.map(([marca, nombre, precio, stock, diametro, unidades, rpm, cfm, ruido, rgb]): ComponenteSeed => ({
    categoria: "Refrigeracion",
    tipo: "Ventiladores",
    watts: 2 * unidades,
    nombre,
    marca,
    precio,
    stock,
    descripcion:
      `${unidades > 1 ? `Pack de ${unidades} ventiladores` : "Ventilador"} de ${diametro} mm, ` +
      `hasta ${rpm} RPM y ${cfm} CFM con ${ruido} dBA. Conector 4 pines PWM.` +
      (rgb !== NO ? ` Iluminación ${rgb}.` : ""),
    en: {
      nombre: `${marca} ${nombre} ${unidades > 1 ? "Fans" : "Fan"}`,
      descripcion:
        `${unidades > 1 ? `Pack of ${unidades} ${diametro} mm fans` : `${diametro} mm fan`}, ` +
        `up to ${rpm} RPM and ${cfm} CFM at ${ruido} dBA. 4-pin PWM connector.` +
        (rgb !== NO ? ` ${rgb} lighting.` : ""),
    },
    valores: {
      Diametro: String(diametro),
      Unidades: String(unidades),
      "Velocidad maxima": String(rpm),
      "Flujo de aire": String(cfm),
      "Ruido maximo": String(ruido),
      Conector: "4 pines PWM",
      RGB: rgb,
    },
  })),
];

// ─── Conectividad: placas de red (componentes) ───────────────────────

type Nic = [marca: string, nombre: string, precio: number, stock: number, conexion: string, interfaz: string, velocidad: number, bluetooth: string];
const NICS: Nic[] = [
  ["TP-Link", "Archer TX20E", 40000, 12, "WiFi 6", "PCIe x1", 1800, "5.2"],
  ["TP-Link", "Archer TBE550E", 120000, 3, "WiFi 7", "PCIe x1", 9300, "5.4"],
  ["ASUS", "PCE-AX3000", 60000, 4, "WiFi 6", "PCIe x1", 3000, "5.0"],
  ["MSI", "Herald BE6500 WiFi 7", 95000, 8, "WiFi 7", "PCIe x1", 6500, "5.4"],
  ["ASUS", "USB-AX55 AX1800", 55000, 8, "WiFi 6", "USB", 1800, NO],
  ["TP-Link", "TX201 Ethernet 2.5G", 30000, 10, "Ethernet 2.5G", "PCIe x1", 2500, NO],
  ["QNAP", "QXG-10G2T 10GbE", 180000, 2, "Ethernet 10G", "PCIe x4", 10000, NO],
  ["ASUS", "USB-AC53 AC1200", 25000, 25, "WiFi 5", "USB", 1200, NO],
  ["TP-Link", "Archer TX20U", 35000, 0, "WiFi 6", "USB", 1800, NO],
];

const placasDeRed = NICS.map(([marca, nombre, precio, stock, conexion, interfaz, velocidad, bluetooth]): ComponenteSeed => {
  const esUsb = interfaz === "USB";
  return {
    categoria: "Conectividad",
    tipo: "Placa de red",
    watts: esUsb ? 2 : 8,
    nombre,
    marca,
    precio,
    stock,
    descripcion:
      `${esUsb ? "Adaptador USB" : "Placa de red"} ${conexion} (${interfaz}) de hasta ${velocidad} Mbps.` +
      (bluetooth !== NO ? ` Incluye Bluetooth ${bluetooth}.` : ""),
    en: {
      nombre: `${marca} ${nombre} ${esUsb ? "USB Adapter" : "Network Card"}`,
      descripcion:
        `${conexion} ${esUsb ? "USB adapter" : "network card"} (${interfaz}), up to ${velocidad} Mbps.` +
        (bluetooth !== NO ? ` Bluetooth ${bluetooth} included.` : ""),
    },
    valores: {
      Conexion: conexion,
      Interfaz: interfaz,
      "Velocidad maxima": String(velocidad),
      Bluetooth: bluetooth,
    },
  };
});

export const componentesDemo: ComponenteSeed[] = [
  ...procesadores,
  ...placasDeVideo,
  ...memoriasRam,
  ...motherboards,
  ...fuentes,
  ...almacenamiento,
  ...gabinetes,
  ...refrigeracion,
  ...placasDeRed,
];

// ─── Productos que no son componentes ────────────────────────────────
// [marca, nombre, precio, stock, descripcion, nombre en ingles, descripcion en ingles]
type Simple = [marca: string, nombre: string, precio: number, stock: number, es: string, nombreEn: string, en: string];

const simples = (categoria: ProductoSeed["categoria"], lista: Simple[]): ProductoSeed[] =>
  lista.map(([marca, nombre, precio, stock, descripcion, nombreEn, descripcionEn]) => ({
    categoria,
    nombre,
    marca,
    precio,
    stock,
    descripcion,
    en: { nombre: nombreEn, descripcion: descripcionEn },
  }));

// Equipos: las especificaciones se arman igual para todos
type Equipo = [marca: string, nombre: string, precio: number, stock: number, cpu: string, ram: string, disco: string, grafica: string, extra: string, extraEn: string];

const equipos = (categoria: "Computadoras" | "Notebooks", lista: Equipo[]): ProductoSeed[] =>
  lista.map(([marca, nombre, precio, stock, cpu, ram, disco, grafica, extra, extraEn]) => ({
    categoria,
    nombre,
    marca,
    precio,
    stock,
    descripcion: `${cpu}, ${ram} de RAM, ${disco} y ${grafica}. ${extra}`,
    en: {
      nombre: nombre.replace(/^PC Gamer/, "Gaming PC").replace(/^PC Oficina/, "Office PC").replace(/^PC Hogar/, "Home PC")
        .replace(/^PC Diseño/, "Design PC").replace(/^PC Streaming/, "Streaming PC"),
      descripcion: `${cpu}, ${ram} RAM, ${disco} and ${grafica.replace("gráficos integrados", "integrated graphics")}. ${extraEn}`,
    },
  }));

const computadoras = equipos("Computadoras", [
  ["JS Computación", "PC Gamer Ryzen 5 5600 RTX 5060 Ti", 1818000, 6, "Ryzen 5 5600", "16 GB DDR4", "SSD NVMe 1 TB", "GeForce RTX 5060 Ti 8 GB", "Armada y probada en el local, ideal para jugar en 1080p en calidad ultra.", "Built and tested in store, great for 1080p gaming on ultra settings."],
  ["JS Computación", "PC Gamer Ryzen 5 7500F RTX 5060", 2686000, 5, "Ryzen 5 7500F", "32 GB DDR5", "SSD NVMe 1 TB", "GeForce RTX 5060 8 GB", "Juega en 1080p en calidad ultra con DLSS 4.", "Plays at 1080p on ultra settings with DLSS 4."],
  ["JS Computación", "PC Gamer Ryzen 5 5500 RTX 3050", 1240000, 8, "Ryzen 5 5500", "16 GB DDR4", "SSD NVMe 500 GB", "GeForce RTX 3050 6 GB", "Nuestra PC gamer de entrada, para esports y juegos livianos.", "Our entry-level gaming PC, for esports and light games."],
  ["JS Computación", "PC Gamer Ryzen 7 7800X3D RTX 5070", 4050000, 3, "Ryzen 7 7800X3D", "32 GB DDR5 6000", "SSD NVMe 2 TB", "GeForce RTX 5070 12 GB", "Pensada para 1440p a más de 144 FPS.", "Built for 1440p at over 144 FPS."],
  ["JS Computación", "PC Gamer Ryzen 7 9800X3D RTX 5080", 7355000, 1, "Ryzen 7 9800X3D", "64 GB DDR5 6000", "SSD NVMe 2 TB", "GeForce RTX 5080 16 GB", "Nuestro equipo tope de gama para 4K.", "Our flagship build for 4K gaming."],
  ["JS Computación", "PC Gamer Core Ultra 7 265KF RTX 5070", 4050000, 2, "Core Ultra 7 265KF", "32 GB DDR5", "SSD NVMe 2 TB", "GeForce RTX 5070 12 GB", "Para jugar en 1440p y editar video.", "For 1440p gaming and video editing."],
  ["JS Computación", "PC Streaming Ryzen 7 9800X3D RX 9070 XT", 5785000, 2, "Ryzen 7 9800X3D", "64 GB DDR5", "SSD NVMe 2 TB", "Radeon RX 9070 XT 16 GB", "Para jugar y transmitir al mismo tiempo, en blanco.", "To game and stream at the same time, in white."],
  ["JS Computación", "PC Oficina Ryzen 5 9600X", 1240000, 10, "Ryzen 5 9600X", "16 GB DDR5", "SSD NVMe 500 GB", "gráficos integrados Radeon", "Rápida y silenciosa para trabajo y estudio.", "Fast and quiet for work and study."],
  ["JS Computación", "PC Hogar Core i5-14400", 1364000, 12, "Core i5-14400", "32 GB DDR4", "SSD NVMe 1 TB", "gráficos integrados UHD 730", "Para navegar, clases virtuales y ofimática.", "For browsing, online classes and office work."],
  ["JS Computación", "PC Diseño Ryzen 7 9700X RTX 5070", 5207000, 0, "Ryzen 7 9700X", "64 GB DDR5", "SSD NVMe 2 TB", "GeForce RTX 5070 12 GB", "Para diseño 3D, render y edición profesional.", "For 3D design, rendering and pro editing."],
  ["HP", "Pro Mini 400 G9", 1157000, 6, "Core i5-13500T", "16 GB DDR4", "SSD NVMe 512 GB", "gráficos integrados UHD 770", "Mini PC corporativa con Windows 11 Pro.", "Business mini PC with Windows 11 Pro."],
  ["Dell", "Pro Micro Ryzen 5 8500G", 1157000, 5, "Ryzen 5 8500G", "16 GB DDR5", "SSD NVMe 512 GB", "gráficos integrados Radeon 740M", "Mini PC de oficina que se puede colgar detrás del monitor.", "Office mini PC that mounts behind the monitor."],
  ["Dell", "Pro Slim Core i5-14500", 1198000, 4, "Core i5-14500", "8 GB DDR5", "SSD NVMe 512 GB", "gráficos integrados UHD 770", "Equipo de oficina compacto y confiable, con WiFi.", "Compact and reliable office desktop with WiFi."],
  ["ASUS", "NUC 14 Pro Core Ultra 5", 1322000, 3, "Core Ultra 5 125H", "16 GB DDR5", "SSD NVMe 512 GB", "gráficos integrados Intel Arc", "Mini PC de 0,5 litros con WiFi 6E y Thunderbolt 4.", "0.5 liter mini PC with WiFi 6E and Thunderbolt 4."],
  ["Apple", "Mac mini M4", 1736000, 4, "Chip Apple M4 de 10 núcleos", "16 GB", "SSD 256 GB", "GPU de 10 núcleos", "Compacta, silenciosa y muy eficiente.", "Compact, quiet and very efficient."],
  ["HP", 'All in One 24" Ryzen 5', 1116000, 5, "Ryzen 5 7520U", "8 GB", "SSD 512 GB", 'pantalla Full HD de 23,8"', "Todo en uno con cámara y parlantes integrados.", "All-in-one with built-in webcam and speakers."],
]);

const notebooks = equipos("Notebooks", [
  ["Lenovo", 'IdeaPad Slim 3 15" Ryzen 5', 909000, 12, "Ryzen 5 7520U", "8 GB", "SSD 512 GB", 'pantalla Full HD de 15,6"', "Liviana, para estudio y trabajo.", "Lightweight, for study and work."],
  ["ASUS", "TUF Gaming A16 Ryzen 7 RTX 5050", 2149000, 6, "Ryzen 7 260", "16 GB", "SSD 512 GB", "GeForce RTX 5050 8 GB", 'Pantalla Full HD+ de 16" a 144 Hz.', '16" Full HD+ 144 Hz display.'],
  ["ASUS", "ROG Zephyrus G16 Core Ultra 9 RTX 5070", 4959000, 2, "Core Ultra 9 386H", "32 GB", "SSD 1 TB", "GeForce RTX 5070 8 GB", 'Pantalla 2.5K de 16" a 240 Hz y cuerpo de aluminio.', '16" 2.5K 240 Hz display and aluminum body.'],
  ["Dell", "Pro 14 Essential Core Ultra 5", 1570000, 5, "Core Ultra 5 235U", "16 GB", "SSD 512 GB", 'pantalla Full HD+ de 14"', "Notebook de trabajo con Windows 11 Pro.", "Business laptop with Windows 11 Pro."],
  ["Dell", "15 Ryzen 5 120Hz", 826000, 15, "Ryzen 5", "8 GB", "SSD 512 GB", 'pantalla Full HD de 15,6" a 120 Hz', "Para tareas del día a día y estudio.", "For everyday tasks and study."],
  ["Acer", "Aspire 7 Core 7 RTX 3050", 1488000, 7, "Core 7 240H", "16 GB", "SSD 512 GB", "GeForce RTX 3050 6 GB", 'Pantalla Full HD de 15,6" a 144 Hz.', '15.6" Full HD 144 Hz display.'],
  ["Alienware", "16 Aurora Core 7 RTX 5050", 2975000, 3, "Core 7 240H", "16 GB", "SSD 1 TB", "GeForce RTX 5050 8 GB", 'Pantalla WQXGA de 16" a 120 Hz.', '16" WQXGA 120 Hz display.'],
  ["Dell", "Inspiron 16 5640 Core 7", 1529000, 8, "Core 7 150U", "16 GB", "SSD 1 TB", 'pantalla Full HD+ de 16"', "Pantalla grande para trabajar cómodo.", "Large display for comfortable work."],
  ["ASUS", "Zenbook S 14 Core Ultra 9", 3554000, 2, "Core Ultra 9 386H", "32 GB", "SSD 1 TB", 'pantalla 3K de 14"', "Ultraportátil premium de menos de 1,2 kg.", "Premium ultraportable under 1.2 kg."],
  ["ASUS", "Vivobook 15 Ryzen 5", 909000, 11, "Ryzen 5 150", "8 GB", "SSD 512 GB", 'pantalla Full HD de 15,6"', "Bisagra de 180° y cámara con tapa de privacidad.", "180° hinge and webcam privacy shutter."],
  ["ASUS", "TUF Gaming F16 Core i7 RTX 5050", 2397000, 6, "Core i7-14650HX", "16 GB", "SSD 1 TB", "GeForce RTX 5050 8 GB", "Construcción reforzada con certificación militar.", "Military-grade rugged build."],
  ["ASUS", "ROG Strix G16 Ryzen 9 RTX 5060", 3223000, 0, "Ryzen 9 8940HX", "16 GB", "SSD 1 TB", "GeForce RTX 5060 8 GB", 'Pantalla de 16" a 165 Hz y teclado RGB.', '16" 165 Hz display and RGB keyboard.'],
  ["ASUS", "Zenbook 14 OLED Core Ultra 5", 2066000, 4, "Core Ultra 5 125H", "16 GB", "SSD 512 GB", 'pantalla OLED de 14"', "Batería de hasta 15 horas.", "Up to 15 hours of battery life."],
  ["ASUS", "Vivobook Go 15 Ryzen 5", 826000, 9, "Ryzen 5", "16 GB", "SSD 512 GB", 'pantalla Full HD de 15,6"', "Liviana y económica, para estudiar.", "Light and affordable, for studying."],
  ["ASUS", "V16 Core 7 RTX 5050", 2231000, 7, "Core 7 240H", "32 GB", "SSD 1 TB", "GeForce RTX 5050 8 GB", 'Pantalla WUXGA de 16" a 144 Hz.', '16" WUXGA 144 Hz display.'],
  ["ASUS", "Vivobook S16 OLED Ryzen AI 7", 1983000, 5, "Ryzen AI 7 445", "16 GB", "SSD 512 GB", 'pantalla OLED de 16"', "Pantalla OLED y gran autonomía.", "OLED display and long battery life."],
  ["Apple", 'MacBook Air 13" M5', 2727000, 3, "Chip Apple M5", "16 GB", "SSD 512 GB", 'pantalla Liquid Retina de 13,6"', "Sin ventiladores y con hasta 18 horas de batería.", "Fanless with up to 18 hours of battery."],
  ["Apple", 'MacBook Pro 14" M4', 3967000, 2, "Chip Apple M4", "16 GB", "SSD 512 GB", 'pantalla Liquid Retina XDR de 14,2"', "Para edición de foto y video profesional.", "For professional photo and video editing."],
]);

const teclados = simples("Teclados", [
  ["Redragon", "Teclado Kumara K552 RGB", 45000, 25, "Teclado mecánico TKL con switches Outemu Blue, retroiluminación RGB y cable USB.", "Kumara K552 RGB Keyboard", "TKL mechanical keyboard with Outemu Blue switches, RGB backlight and USB cable."],
  ["Redragon", "Teclado Fizz K617 60%", 40000, 18, "Teclado mecánico 60% con switches Outemu Red, RGB y cable USB-C desmontable.", "Fizz K617 60% Keyboard", "60% mechanical keyboard with Outemu Red switches, RGB and detachable USB-C cable."],
  ["HyperX", "Teclado Alloy Origins Core", 110000, 10, "Teclado mecánico TKL con switches HyperX Red, cuerpo de aluminio y RGB.", "Alloy Origins Core Keyboard", "TKL mechanical keyboard with HyperX Red switches, aluminum body and RGB."],
  ["HyperX", "Teclado Alloy Origins 65", 100000, 6, "Teclado mecánico 65% con switches HyperX Aqua táctiles y RGB.", "Alloy Origins 65 Keyboard", "65% mechanical keyboard with tactile HyperX Aqua switches and RGB."],
  ["Logitech", "Teclado G213 Prodigy", 60000, 14, "Teclado de membrana completo, resistente a salpicaduras, con RGB por zonas.", "G213 Prodigy Keyboard", "Full-size membrane keyboard, spill resistant, with zone RGB."],
  ["Logitech", "Teclado K380 Multi-Device", 45000, 20, "Teclado Bluetooth compacto que se conecta a 3 dispositivos a la vez.", "K380 Multi-Device Keyboard", "Compact Bluetooth keyboard that pairs with 3 devices at once."],
  ["Logitech", "Combo Teclado y Mouse MK295 Silent", 45000, 30, "Combo inalámbrico silencioso de teclado completo y mouse, con un solo receptor USB.", "MK295 Silent Keyboard and Mouse Combo", "Silent wireless full-size keyboard and mouse combo with a single USB receiver."],
  ["Corsair", "Teclado K65 Plus Wireless 75%", 190000, 3, "Teclado mecánico 75% inalámbrico (2.4 GHz y Bluetooth) con RGB y perilla multimedia.", "K65 Plus Wireless 75% Keyboard", "Wireless (2.4 GHz and Bluetooth) 75% mechanical keyboard with RGB and media dial."],
  ["Razer", "Teclado Huntsman Mini", 150000, 5, "Teclado óptico 60% con switches Razer Linear Red y Chroma RGB.", "Huntsman Mini Keyboard", "60% optical keyboard with Razer Linear Red switches and Chroma RGB."],
  ["Razer", "Teclado BlackWidow V4 X", 180000, 4, "Teclado mecánico completo con switches Razer Green, 6 teclas macro y RGB.", "BlackWidow V4 X Keyboard", "Full-size mechanical keyboard with Razer Green switches, 6 macro keys and RGB."],
  ["Corsair", "Teclado K70 Core RGB", 120000, 0, "Teclado mecánico completo con switches Red lineales, RGB y perilla multimedia.", "K70 Core RGB Keyboard", "Full-size mechanical keyboard with linear Red switches, RGB and media dial."],
  ["Corsair", "Teclado K55 Core RGB", 60000, 12, "Teclado de membrana resistente a salpicaduras con RGB por zonas.", "K55 Core RGB Keyboard", "Spill-resistant membrane keyboard with zone RGB."],
  ["Keychron", "Teclado K2 V2", 120000, 6, "Teclado mecánico 75% con switches Gateron Brown, Bluetooth y USB-C.", "K2 V2 Keyboard", "75% mechanical keyboard with Gateron Brown switches, Bluetooth and USB-C."],
  ["Logitech", "Teclado K120 USB", 15000, 40, "Teclado de membrana completo con cable USB, ideal para oficina.", "K120 USB Keyboard", "Full-size USB membrane keyboard, ideal for the office."],
]);

const mouses = simples("Mouse", [
  ["Logitech", "Mouse G502 HERO", 75000, 15, "Mouse gamer con sensor HERO de 25600 DPI, 11 botones y pesas ajustables.", "G502 HERO Mouse", "Gaming mouse with a 25,600 DPI HERO sensor, 11 buttons and adjustable weights."],
  ["Logitech", "Mouse G502 X Plus", 230000, 4, "Mouse gamer inalámbrico Lightspeed con switches híbridos y RGB.", "G502 X Plus Mouse", "Wireless Lightspeed gaming mouse with hybrid switches and RGB."],
  ["Logitech", "Mouse M190 Inalámbrico", 15000, 40, "Mouse inalámbrico 2.4 GHz de tamaño completo, con hasta 18 meses de batería.", "M190 Wireless Mouse", "Full-size 2.4 GHz wireless mouse with up to 18 months of battery."],
  ["Logitech", "Mouse M240 Silent Bluetooth", 35000, 9, "Mouse Bluetooth con clics silenciosos y hasta 18 meses de batería.", "M240 Silent Bluetooth Mouse", "Bluetooth mouse with silent clicks and up to 18 months of battery."],
  ["Razer", "Mouse Viper V3 Pro", 260000, 3, "Mouse inalámbrico ultraliviano de 54 g con sensor de 35000 DPI.", "Viper V3 Pro Mouse", "Ultralight 54 g wireless mouse with a 35,000 DPI sensor."],
  ["Razer", "Mouse Basilisk V3", 85000, 8, "Mouse ergonómico con 11 botones, rueda inteligente y Chroma RGB.", "Basilisk V3 Mouse", "Ergonomic mouse with 11 buttons, smart scroll wheel and Chroma RGB."],
  ["Razer", "Mouse Cobra", 45000, 12, "Mouse liviano de 58 g con sensor de 8500 DPI y RGB.", "Cobra Mouse", "Lightweight 58 g mouse with an 8,500 DPI sensor and RGB."],
  ["HyperX", "Mouse Pulsefire Haste 2", 60000, 10, "Mouse gamer de 53 g con sensor de 26000 DPI y cable flexible.", "Pulsefire Haste 2 Mouse", "53 g gaming mouse with a 26,000 DPI sensor and flexible cable."],
  ["Redragon", "Mouse Cobra M711 RGB", 25000, 30, "Mouse gamer de 10000 DPI con 7 botones programables y RGB.", "Cobra M711 RGB Mouse", "10,000 DPI gaming mouse with 7 programmable buttons and RGB."],
  ["Corsair", "Mouse M55 Lightweight", 30000, 0, "Mouse gamer ambidiestro de 86 g con sensor de 12400 DPI.", "M55 Lightweight Mouse", "86 g ambidextrous gaming mouse with a 12,400 DPI sensor."],
  ["Corsair", "Mouse M75 Wireless", 120000, 6, "Mouse inalámbrico liviano de 89 g con sensor de 26000 DPI y RGB.", "M75 Wireless Mouse", "89 g lightweight wireless mouse with a 26,000 DPI sensor and RGB."],
  ["SteelSeries", "Mouse Rival 3", 45000, 9, "Mouse gamer de 77 g con sensor TrueMove Core de 8500 CPI.", "Rival 3 Mouse", "77 g gaming mouse with an 8,500 CPI TrueMove Core sensor."],
  ["Glorious", "Mouse Model O 2", 80000, 5, "Mouse con diseño de panal de 59 g, sensor BAMF 2.0 de 26000 DPI.", "Model O 2 Mouse", "59 g honeycomb mouse with a 26,000 DPI BAMF 2.0 sensor."],
  ["ASUS", "Mouse TUF Gaming M3 Gen II", 25000, 50, "Mouse gamer con cable de 8000 DPI, resistente al agua (IP56).", "TUF Gaming M3 Gen II Mouse", "8,000 DPI wired gaming mouse, water resistant (IP56)."],
]);

const auriculares = simples("Auriculares", [
  ["HyperX", "Auriculares Cloud Stinger 2", 50000, 18, "Auriculares gamer livianos con micrófono rebatible y conector 3,5 mm.", "Cloud Stinger 2 Headset", "Lightweight gaming headset with flip-to-mute mic and 3.5 mm jack."],
  ["HyperX", "Auriculares Cloud III Wireless", 180000, 5, "Auriculares inalámbricos 2.4 GHz con hasta 120 horas de batería.", "Cloud III Wireless Headset", "2.4 GHz wireless headset with up to 120 hours of battery."],
  ["HyperX", "Auriculares Cloud Alpha", 120000, 7, "Auriculares con cámara dual para graves potentes y micrófono desmontable.", "Cloud Alpha Headset", "Headset with dual-chamber drivers for deep bass and detachable mic."],
  ["Logitech", "Auriculares G435 Lightspeed", 85000, 10, "Auriculares inalámbricos ultralivianos (165 g) por Lightspeed o Bluetooth.", "G435 Lightspeed Headset", "Ultralight (165 g) wireless headset over Lightspeed or Bluetooth."],
  ["Logitech", "Auriculares G PRO X 2 Lightspeed", 350000, 2, "Auriculares inalámbricos para esports con drivers de grafeno de 50 mm.", "G PRO X 2 Lightspeed Headset", "Wireless esports headset with 50 mm graphene drivers."],
  ["Razer", "Auriculares BlackShark V2 X", 55000, 14, "Auriculares para esports con micrófono cardioide y conector 3,5 mm.", "BlackShark V2 X Headset", "Esports headset with cardioid mic and 3.5 mm jack."],
  ["Razer", "Auriculares Barracuda X Chroma", 140000, 0, "Auriculares inalámbricos multiplataforma (2.4 GHz y Bluetooth) con RGB.", "Barracuda X Chroma Headset", "Multi-platform wireless headset (2.4 GHz and Bluetooth) with RGB."],
  ["Corsair", "Auriculares HS55 Stereo", 60000, 9, "Auriculares livianos con almohadillas de espuma viscoelástica.", "HS55 Stereo Headset", "Lightweight headset with memory foam ear cushions."],
  ["Corsair", "Auriculares Virtuoso RGB Wireless XT", 320000, 2, "Auriculares premium inalámbricos con Bluetooth y sonido Hi-Res.", "Virtuoso RGB Wireless XT Headset", "Premium wireless headset with Bluetooth and Hi-Res audio."],
  ["SteelSeries", "Auriculares Arctis Nova 1", 65000, 8, "Auriculares multiplataforma con micrófono ClearCast retráctil.", "Arctis Nova 1 Headset", "Multi-platform headset with retractable ClearCast mic."],
  ["Redragon", "Auriculares Zeus X H510 RGB", 50000, 12, "Auriculares USB con sonido 7.1 virtual, RGB y micrófono desmontable.", "Zeus X H510 RGB Headset", "USB headset with virtual 7.1 sound, RGB and detachable mic."],
  ["JBL", "Auriculares Quantum 100X", 40000, 20, "Auriculares gamer con cable y micrófono desmontable.", "Quantum 100X Headset", "Wired gaming headset with detachable mic."],
  ["Sony", "Auriculares WH-1000XM5", 650000, 3, "Auriculares Bluetooth con la mejor cancelación de ruido y 30 horas de batería.", "WH-1000XM5 Headphones", "Bluetooth headphones with industry-leading noise cancelling and 30 hours of battery."],
  ["Sony", "Auriculares WH-CH520", 75000, 15, "Auriculares Bluetooth livianos con hasta 50 horas de batería.", "WH-CH520 Headphones", "Lightweight Bluetooth headphones with up to 50 hours of battery."],
  ["JBL", "Auriculares Tune 730BT", 85000, 11, "Auriculares Bluetooth con sonido JBL Pure Bass y hasta 76 horas de batería.", "Tune 730BT Headphones", "Bluetooth headphones with JBL Pure Bass sound and up to 76 hours of battery."],
]);

const perifericos = simples("Perifericos", [
  ["Logitech", "Webcam C270 HD", 30000, 25, "Cámara web HD 720p con micrófono incorporado.", "C270 HD Webcam", "720p HD webcam with built-in microphone."],
  ["Logitech", "Webcam Brio 4K", 230000, 3, "Cámara web 4K con HDR y Windows Hello.", "Brio 4K Webcam", "4K webcam with HDR and Windows Hello."],
  ["Razer", "Webcam Kiyo", 110000, 4, "Cámara web Full HD con aro de luz regulable para streaming.", "Kiyo Webcam", "Full HD webcam with an adjustable ring light for streaming."],
  ["HyperX", "Micrófono QuadCast S", 190000, 4, "Micrófono USB de condensador con 4 patrones polares y RGB.", "QuadCast S Microphone", "USB condenser microphone with 4 polar patterns and RGB."],
  ["Fifine", "Micrófono AmpliGame A6V", 45000, 10, "Micrófono USB de condensador con RGB y botón de mute.", "AmpliGame A6V Microphone", "USB condenser microphone with RGB and mute button."],
  ["Fifine", "Micrófono K669B", 35000, 15, "Micrófono USB de condensador con control de volumen.", "K669B Microphone", "USB condenser microphone with volume control."],
  ["Logitech", "Parlantes Z313 2.1", 55000, 12, "Sistema de parlantes 2.1 con subwoofer y 25 W RMS.", "Z313 2.1 Speakers", "2.1 speaker system with subwoofer, 25 W RMS."],
  ["Creative", "Parlantes Pebble V3", 45000, 10, "Parlantes compactos USB-C con Bluetooth 5.0.", "Pebble V3 Speakers", "Compact USB-C speakers with Bluetooth 5.0."],
  ["Edifier", "Parlantes R1280DB", 160000, 4, "Monitores de estantería con Bluetooth, entrada óptica y control remoto.", "R1280DB Speakers", "Bookshelf speakers with Bluetooth, optical input and remote."],
  ["Logitech", "Mousepad G640 Large", 35000, 15, "Mousepad de tela grande (46 x 40 cm) para juegos.", "G640 Large Mousepad", "Large cloth gaming mousepad (46 x 40 cm)."],
  ["Glorious", "Mousepad GMP 2 XL Extended", 35000, 30, "Mousepad extendido de tela con bordes cosidos.", "GMP 2 XL Extended Mousepad", "Extended cloth mousepad with stitched edges."],
  ["Corsair", "Mousepad MM700 RGB Extended", 90000, 6, "Mousepad extendido con iluminación RGB y hub USB.", "MM700 RGB Extended Mousepad", "Extended mousepad with RGB lighting and USB hub."],
  ["GameSir", "Joystick G7 Pro", 140000, 8, "Joystick inalámbrico para Xbox y PC con sticks de efecto Hall.", "G7 Pro Controller", "Wireless controller for Xbox and PC with Hall effect sticks."],
  ["Sony", "Joystick DualSense", 120000, 0, "Joystick de PS5 con gatillos adaptativos, compatible con PC.", "DualSense Controller", "PS5 controller with adaptive triggers, PC compatible."],
  ["HP", "Impresora Smart Tank 5105", 400000, 5, "Impresora multifunción a color con tanques de tinta y WiFi.", "Smart Tank 5105 Printer", "Color all-in-one ink tank printer with WiFi."],
  ["Epson", "Impresora EcoTank ET-2910", 350000, 6, "Impresora multifunción con sistema de tinta continua y WiFi.", "EcoTank ET-2910 Printer", "All-in-one printer with continuous ink system and WiFi."],
  ["Dell", "Webcam Pro WB5023 2K", 120000, 7, "Cámara web 2K QHD con enfoque automático y micrófono con reducción de ruido.", "Pro WB5023 2K Webcam", "2K QHD webcam with autofocus and noise-reducing mic."],
]);

// Monitores: [marca, nombre, precio, stock, pulgadas, resolucion, hz, panel, curvo]
type Monitor = [marca: string, nombre: string, precio: number, stock: number, pulgadas: string, resolucion: "Full HD" | "QHD" | "4K" | "UWFHD" | "UWQHD", hz: number, panel: string, curvo: boolean];
const MONITORES: Monitor[] = [
  ["AOC", 'Monitor 24B1XH2 24" 100Hz', 150000, 15, "24", "Full HD", 100, "IPS", false],
  ["AOC", 'Monitor 24E4UJ 24" 120Hz', 160000, 18, "23,8", "Full HD", 120, "IPS", false],
  ["AOC", 'Monitor 27G42E 27" 200Hz', 270000, 8, "27", "Full HD", 200, "IPS", false],
  ["ASUS", 'Monitor ROG Strix XG27ACMES 27" QHD 255Hz', 620000, 3, "27", "QHD", 255, "Fast IPS", false],
  ["AOC", 'Monitor CU34B3E 34" WQHD 120Hz Curvo', 480000, 5, "34", "UWQHD", 120, "VA", true],
  ["AOC", 'Monitor 24G42E 24" 200Hz', 230000, 12, "24", "Full HD", 200, "IPS", false],
  ["AOC", 'Monitor Q27G4F 27" QHD 180Hz', 360000, 6, "27", "QHD", 180, "IPS", false],
  ["ASUS", 'Monitor TUF Gaming VG259Q5A 24,5" 200Hz', 270000, 9, "24,5", "Full HD", 200, "IPS", false],
  ["ASUS", 'Monitor TUF Gaming VG27AQ5F 27" QHD 220Hz', 430000, 4, "27", "QHD", 220, "IPS", false],
  ["AOC", 'Monitor Q27G42ZE 27" QHD 260Hz', 480000, 5, "27", "QHD", 260, "Fast IPS", false],
  ["AOC", 'Monitor 22B40HM 21,5" 120Hz', 120000, 10, "21,5", "Full HD", 120, "VA", false],
  ["Acer", 'Monitor Nitro XZ322QUV3 31,5" QHD 180Hz Curvo', 450000, 0, "31,5", "QHD", 180, "VA", true],
  ["AOC", 'Monitor AGON AG276UZ 27" 4K 240Hz', 1100000, 2, "27", "4K", 240, "IPS", false],
  ["Samsung", 'Monitor Odyssey OLED G6 27" QHD 360Hz', 1400000, 1, "27", "QHD", 360, "QD-OLED", false],
  ["Acer", 'Monitor Nitro ED320QRS3 31,5" 165Hz Curvo', 260000, 4, "31,5", "Full HD", 165, "VA", true],
  ["BenQ", 'Monitor PD2706QN 27" QHD', 420000, 6, "27", "QHD", 100, "IPS", false],
  ["AOC", 'Monitor 25G4K 25" 420Hz', 650000, 2, "25", "Full HD", 420, "Fast IPS", false],
];
const RESOLUCION_PX = { "Full HD": "1920x1080", QHD: "2560x1440", "4K": "3840x2160", UWFHD: "2560x1080", UWQHD: "3440x1440" } as const;

const monitores: ProductoSeed[] = MONITORES.map(([marca, nombre, precio, stock, pulgadas, resolucion, hz, panel, curvo]) => ({
  categoria: "Monitores",
  nombre,
  marca,
  precio,
  stock,
  descripcion:
    `Monitor ${curvo ? "curvo " : ""}de ${pulgadas}" ${resolucion} (${RESOLUCION_PX[resolucion]}) a ${hz} Hz con panel ${panel}.` +
    (hz >= 144 ? " Ideal para juegos competitivos, con FreeSync / G-Sync compatible." : " Ideal para trabajo y estudio."),
  en: {
    nombre: nombre.replace(/^Monitor /, "").replace(" Curvo", " Curved") + " Monitor",
    descripcion:
      `${pulgadas.replace(",", ".")}" ${curvo ? "curved " : ""}${resolucion} (${RESOLUCION_PX[resolucion]}) ${hz} Hz ${panel} monitor.` +
      (hz >= 144 ? " Great for competitive gaming, FreeSync / G-Sync compatible." : " Great for work and study."),
  },
}));

const sillas = simples("Sillas Gamer", [
  ["Cooler Master", "Silla Caliber X2", 280000, 6, "Silla gamer de cuero sintético, reclinable hasta 180° y apoyabrazos 4D. Soporta 150 kg.", "Caliber X2 Chair", "Faux leather gaming chair, reclines to 180°, 4D armrests. Holds 150 kg."],
  ["ASUS", "Silla ROG Destrier SL400", 650000, 3, "Silla ergonómica con respaldo de malla, soporte lumbar regulable y apoyabrazos 4D.", "ROG Destrier SL400 Chair", "Ergonomic mesh-back chair with adjustable lumbar support and 4D armrests."],
  ["Anda Seat", "Silla Kaiser 3 XL", 520000, 4, "Silla gamer premium de tela, talle XL, con soporte lumbar magnético y apoyabrazos 4D.", "Kaiser 3 XL Chair", "Premium fabric gaming chair, XL size, with magnetic lumbar support and 4D armrests."],
  ["Anda Seat", "Silla Luna", 330000, 5, "Silla gamer de tela gris, reclinable 160° con almohadón lumbar.", "Luna Chair", "Grey fabric gaming chair, 160° recline with lumbar pillow."],
  ["ONEX", "Silla STC X Hardcore", 380000, 3, "Silla gamer robusta de cuero sintético, reclinable 160°.", "STC X Hardcore Chair", "Sturdy faux leather gaming chair, 160° recline."],
  ["Secretlab", "Silla Titan Evo", 900000, 2, "Silla premium con soporte lumbar regulable integrado y apoyabrazos 4D magnéticos.", "Titan Evo Chair", "Premium chair with built-in adjustable lumbar support and magnetic 4D armrests."],
  ["Razer", "Silla Iskur V2 X", 520000, 3, "Silla gamer con soporte lumbar ergonómico y espuma de alta densidad.", "Iskur V2 X Chair", "Gaming chair with ergonomic lumbar support and high-density foam."],
  ["Noblechairs", "Silla Hero", 750000, 0, "Silla de cuero PU de alta calidad con ajuste lumbar y apoyabrazos 4D.", "Hero Chair", "High-quality PU leather chair with lumbar adjustment and 4D armrests."],
  ["Razer", "Silla Fujin Mesh", 600000, 3, "Silla de malla transpirable con soporte lumbar ajustable y apoyabrazos 4D.", "Fujin Mesh Chair", "Breathable mesh chair with adjustable lumbar support and 4D armrests."],
  ["ONEX", "Silla GE300", 230000, 12, "Silla gamer y de oficina transpirable, reclinable 155°.", "GE300 Chair", "Breathable gaming and office chair, 155° recline."],
  ["Cooler Master", "Silla Caliber R1S Camo", 250000, 7, "Silla gamer con diseño camuflado, reclinable 180° y almohadones incluidos.", "Caliber R1S Camo Chair", "Camo-pattern gaming chair, 180° recline, pillows included."],
]);

const insumos = simples("Insumos", [
  ["Arctic", "Pasta Termica MX-6 4g", 15000, 40, "Pasta térmica de alto rendimiento, no conductiva, para CPU y GPU.", "MX-6 Thermal Paste 4g", "High-performance non-conductive thermal paste for CPU and GPU."],
  ["Thermal Grizzly", "Pasta Termica Kryonaut 1g", 20000, 15, "Pasta térmica premium para overclock, con aplicador.", "Kryonaut Thermal Paste 1g", "Premium overclocking thermal paste with applicator."],
  ["Noctua", "Pasta Termica NT-H2 3.5g", 22000, 12, "Pasta térmica de Noctua con toallitas limpiadoras incluidas.", "NT-H2 Thermal Paste 3.5g", "Noctua thermal paste with cleaning wipes included."],
  ["Belkin", "Cable HDMI 4K 2m", 15000, 50, "Cable HDMI de alta velocidad con Ethernet, compatible con 4K.", "4K HDMI Cable 2m", "High speed HDMI cable with Ethernet, 4K compatible."],
  ["Ugreen", "Cable DisplayPort 1.4 2m", 15000, 25, "Cable DisplayPort 1.4 compatible con 8K a 60 Hz y 4K a 144 Hz.", "DisplayPort 1.4 Cable 2m", "DisplayPort 1.4 cable supporting 8K 60 Hz and 4K 144 Hz."],
  ["Ugreen", "Cable de red UTP Cat6 5m", 9000, 35, "Cable de red Cat6 Gigabit con fichas RJ45.", "Cat6 UTP Network Cable 5m", "Gigabit Cat6 network cable with RJ45 plugs."],
  ["Choetech", "Cable USB-C a USB-C 100W 2m", 12000, 30, "Cable USB-C con carga rápida de 100 W (PD).", "USB-C to USB-C 100W Cable 2m", "USB-C cable with 100 W (PD) fast charging."],
  ["Brother", "Cartucho LC436 Negro", 25000, 25, "Cartucho de tinta negra original para impresoras Brother MFC-J.", "LC436 Black Cartridge", "Original black ink cartridge for Brother MFC-J printers."],
  ["Brother", "Cartucho LC432XL Negro", 40000, 18, "Cartucho de tinta negra de alto rendimiento para impresoras Brother MFC-J.", "LC432XL Black Cartridge", "High-yield black ink cartridge for Brother MFC-J printers."],
  ["Epson", "Botella de tinta T502 Negro", 15000, 40, "Botella de tinta original para impresoras EcoTank.", "T502 Black Ink Bottle", "Original ink bottle for EcoTank printers."],
  ["Brother", "Toner TN-2450", 70000, 0, "Tóner negro original para impresoras láser Brother, hasta 3000 páginas.", "TN-2450 Toner", "Original black toner for Brother laser printers, up to 3,000 pages."],
  ["SanDisk", "Pendrive Ultra Flair 128GB", 15000, 35, "Pendrive USB 3.0 de 128 GB con carcasa metálica.", "Ultra Flair 128GB Flash Drive", "128 GB USB 3.0 flash drive with metal casing."],
  ["Corsair", "Pasta Termica XTM70", 25000, 30, "Pasta térmica de alto rendimiento para overclock, con espátula.", "XTM70 Thermal Paste", "High-performance overclocking thermal paste with spatula."],
  ["BENFEI", "Lector de tarjetas SD y MicroSD USB-C", 12000, 30, "Lector de tarjetas SD y MicroSD con conector USB-C.", "USB-C SD and MicroSD Card Reader", "SD and MicroSD card reader with USB-C connector."],
  ["Cooler Master", "Pasta Termica CryoFuze 7", 22000, 45, "Pasta térmica de nano diamante para CPU y GPU.", "CryoFuze 7 Thermal Paste", "Nano-diamond thermal paste for CPU and GPU."],
  ["Cygnett", "Pilas AA recargables USB-C x4", 30000, 20, "Pack de 4 pilas AA que se cargan por USB-C.", "USB-C Rechargeable AA Batteries x4", "Pack of 4 AA batteries that charge over USB-C."],
]);

const conectividad = simples("Conectividad", [
  ["ASUS", "Router RT-BE58U WiFi 7", 140000, 10, "Router WiFi 7 doble banda BE3600 con puerto 2.5G.", "RT-BE58U WiFi 7 Router", "BE3600 dual-band WiFi 7 router with a 2.5G port."],
  ["TP-Link", "Sistema Mesh Deco X20 Pack x2", 190000, 4, "Sistema WiFi 6 mesh para cubrir toda la casa, hasta 370 m².", "Deco X20 Mesh System 2-Pack", "WiFi 6 mesh system for whole-home coverage, up to 370 m²."],
  ["ASUS", "Router RT-AX1800S", 85000, 6, "Router WiFi 6 AX1800 con control parental AiProtection.", "RT-AX1800S Router", "AX1800 WiFi 6 router with AiProtection parental controls."],
  ["TP-Link", "Switch TL-SG108 8 puertos", 30000, 15, "Switch de escritorio de 8 puertos Gigabit, carcasa metálica.", "TL-SG108 8-Port Switch", "8-port Gigabit desktop switch, metal casing."],
  ["TP-Link", "Repetidor RE315 AC1200", 35000, 12, "Repetidor WiFi doble banda para ampliar la cobertura.", "RE315 AC1200 Range Extender", "Dual-band WiFi range extender."],
  ["ASUS", "Access Point ExpertWiFi EBA63", 150000, 3, "Access point WiFi 6 AX3000 de techo, alimentado por PoE.", "ExpertWiFi EBA63 Access Point", "Ceiling-mount AX3000 WiFi 6 access point powered over PoE."],
]);

const accesorios = simples("Accesorios", [
  ["Choetech", "Lampara LED para monitor", 45000, 8, "Barra de luz LED para monitor con perilla inalámbrica y temperatura regulable.", "LED Monitor Light Bar", "LED monitor light bar with wireless dial and adjustable temperature."],
  ["Bonelk", "Hub USB-C 8 en 1", 50000, 25, "Hub USB-C con HDMI 4K, USB, lector de tarjetas y carga de 100 W.", "8-in-1 USB-C Hub", "USB-C hub with 4K HDMI, USB, card reader and 100 W charging."],
  ["Arctic", "Soporte de monitor Z1 Basic", 50000, 10, 'Brazo de escritorio para monitores de 13" a 43".', "Z1 Basic Monitor Arm", 'Desk mount arm for 13" to 43" monitors.'],
  ["Choetech", "Soporte para notebook de aluminio", 25000, 15, "Soporte plegable de aluminio con altura regulable.", "Aluminum Laptop Stand", "Foldable aluminum stand with adjustable height."],
  ["Bonelk", "Soporte para notebook Elevate 360", 45000, 6, "Soporte de aluminio con base giratoria de 360°.", "Elevate 360 Laptop Stand", "Aluminum stand with a 360° rotating base."],
  ["Apple", "Smartwatch Apple Watch SE 3 44mm", 450000, 6, "Reloj inteligente con GPS, detección de caídas y seguimiento de actividad.", "Apple Watch SE 3 44mm", "Smartwatch with GPS, fall detection and activity tracking."],
  ["JBL", "Parlante Flip 6 Bluetooth", 190000, 5, "Parlante portátil Bluetooth resistente al agua (IP67), 12 horas de batería.", "Flip 6 Bluetooth Speaker", "Portable waterproof (IP67) Bluetooth speaker, 12-hour battery."],
  ["Anker", "Power Bank 20000mAh 87W", 80000, 20, "Batería externa de 20000 mAh con cable USB-C integrado y carga de 87 W.", "20000mAh 87W Power Bank", "20,000 mAh power bank with built-in USB-C cable and 87 W charging."],
  ["Anker", "Cargador GaN 100W", 70000, 14, "Cargador GaN de 100 W para notebook y celular.", "100W GaN Charger", "100 W GaN charger for laptop and phone."],
  ["Everki", 'Mochila Atlas para notebook 15,6"', 90000, 9, "Mochila acolchada con compartimento para notebook, apta para control de aeropuerto.", 'Atlas 15.6" Laptop Backpack', "Padded backpack with checkpoint-friendly laptop compartment."],
  ["Cord Daddy", "Organizador de cables", 30000, 30, "Estuche para cables, cargadores y accesorios.", "Cable Organizer", "Case for cables, chargers and accessories."],
  ["Cygnett", "Power Bank Boost 20K", 55000, 0, "Batería externa de 20000 mAh con USB-C y USB-A.", "Boost 20K Power Bank", "20,000 mAh power bank with USB-C and USB-A."],
  ["Arctic", "Kit de destornilladores de precision", 25000, 16, "Kit de destornilladores de precisión con puntas magnéticas para PC y electrónica.", "Precision Screwdriver Kit", "Precision screwdriver kit with magnetic bits for PCs and electronics."],
]);

export const otrosProductosDemo: ProductoSeed[] = [
  ...computadoras,
  ...notebooks,
  ...teclados,
  ...mouses,
  ...auriculares,
  ...perifericos,
  ...monitores,
  ...sillas,
  ...insumos,
  ...conectividad,
  ...accesorios,
];
