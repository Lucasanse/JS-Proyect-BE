import "dotenv/config";
import { prisma } from "../src/utils/prisma";
import { hashPassword } from "better-auth/crypto";
import {
  CATEGORIAS,
  alicuotasPorCategoria,
  atributosPorTipo,
  componentes,
  mejorValorPorAtributo,
  idiomas,
  otrosProductos,
  servicios,
  tiposNotificacion,
  traduccionesCategoriasEn,
  traduccionesEn,
  traduccionesTiposEn,
  type AtributoSeed,
  type CodigoIdioma,
  type ComponenteSeed,
  type NombreCategoria,
  type ProductoSeed,
  type TipoComponente,
} from "./seed/datos";
import { componentesDemo, otrosProductosDemo } from "./seed/catalogoDemo";
import { borrarImagenDelSeed, esImagenDelSeed, esImagenLocal, imagenDeProducto } from "./seed/imagenes";
import { cargarActividadDemo, clientesDemo, type DatosUsuario } from "./seed/demo";
import { cargarVidriera } from "./seed/vidriera";
import { cargarArmadosRecomendados } from "./seed/armadosRecomendados";

// Seed completo de la app (catalogo + datos de la demo). Se puede correr las veces que haga falta:
//  - lo "de configuracion" (idiomas, usuarios, categorias, atributos, tipos de notificacion) se sincroniza siempre;
//  - los productos se crean si no existen (se buscan por nombre) y no se pisa lo que cambio el admin;
//  - las ventas, solicitudes y demas actividad de la demo se cargan una sola vez (si ya estan, se saltean).
// Para dejar la demo "limpia" antes de presentar: npm run demo:reset (ver README).

// Object.entries pierde el tipo de las claves; este helper lo conserva.
const entries = <T extends object>(obj: T) =>
  Object.entries(obj) as [Extract<keyof T, string>, T[keyof T]][];

// Crea (o actualiza) un usuario con su cuenta de email y contraseña, igual que lo
// haria Better Auth en el registro. Se usa el hash de Better Auth para que el login funcione.
async function upsertUsuario(datos: DatosUsuario, password: string) {
  const usuario = await prisma.usuario.upsert({
    where: { correo: datos.correo },
    create: datos,
    update: datos,
  });

  const hash = await hashPassword(password);
  const cuenta = await prisma.cuenta.findFirst({
    where: { idUsuario: usuario.id, providerId: "credential" },
  });
  if (cuenta) {
    await prisma.cuenta.update({
      where: { id: cuenta.id },
      data: { password: hash },
    });
  } else {
    await prisma.cuenta.create({
      data: {
        idUsuario: usuario.id,
        accountId: String(usuario.id),
        providerId: "credential",
        password: hash,
      },
    });
  }
  return usuario;
}

// Todo el catalogo del seed: el original y el de la demo
const todosLosComponentes: readonly ComponenteSeed[] = [...componentes, ...componentesDemo];
const todosLosOtros: readonly ProductoSeed[] = [...otrosProductos, ...otrosProductosDemo];
const todosLosProductos: readonly (ProductoSeed & { tipo?: string })[] = [...todosLosComponentes, ...todosLosOtros];

async function main() {
  const inicio = Date.now();

  // 1. Idiomas (se ejecuta SIEMPRE, aunque ya haya productos)
  const idsIdioma = {} as Record<CodigoIdioma, number>;
  for (const idioma of idiomas) {
    const creado = await prisma.idioma.upsert({
      where: { codigo: idioma.codigo },
      create: idioma,
      update: {},
    });
    idsIdioma[idioma.codigo] = creado.idIdioma;
  }

  // 2. Usuarios (se ejecuta SIEMPRE)
  const admin = await upsertUsuario(
    {
      nombreCompleto: "Administrador",
      correo: "admin@admin.com",
      correoVerificado: true,
      rol: "ADMIN",
      idIdioma: idsIdioma.es,
      cargo: "Administrador general",
    },
    "admin",
  );

  const cliente = await upsertUsuario(
    {
      nombreCompleto: "Usuario de Prueba",
      correo: "user@user.com",
      correoVerificado: true,
      rol: "CLIENTE",
      idIdioma: idsIdioma.es,
      direccion: "Calle Falsa 123, Allen",
      telefono: "2995551234",
      creadoEn: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000),
    },
    "user",
  );
  console.log(`Admin   -> ${admin.correo} / admin`);
  console.log(`Usuario -> ${cliente.correo} / user`);

  // Mas clientes de prueba (todos con contraseña "cliente"); uno en ingles y uno deshabilitado
  const otrosClientes: DatosUsuario[] = [
    ...[
      { nombreCompleto: "María González", correo: "maria@cliente.com", direccion: "Av. Argentina 450, Neuquén", telefono: "2994102233" },
      { nombreCompleto: "Juan Pérez", correo: "juan@cliente.com", direccion: "Belgrano 1220, Allen", telefono: "2994567788" },
      { nombreCompleto: "Lucía Fernández", correo: "lucia@cliente.com", direccion: "Mitre 85, General Roca", telefono: "2995013344" },
      { nombreCompleto: "John Smith", correo: "john@cliente.com", direccion: "Roca 760, Cipolletti", telefono: "2994889900", idIdioma: idsIdioma.en },
      { nombreCompleto: "Carlos Ramírez", correo: "carlos@cliente.com", direccion: "San Martín 300, Allen", telefono: "2994221100", habilitado: false },
    ].map((u, i) => ({
      correoVerificado: true,
      rol: "CLIENTE",
      idIdioma: idsIdioma.es,
      creadoEn: new Date(Date.now() - (380 - i * 20) * 24 * 60 * 60 * 1000),
      ...u,
    })),
    ...clientesDemo(idsIdioma.es, idsIdioma.en),
  ];
  for (const datos of otrosClientes) {
    await upsertUsuario(datos, "cliente");
  }
  const totalClientes = await prisma.usuario.count({ where: { rol: "CLIENTE" } });
  console.log(`Clientes: ${totalClientes} (los de prueba con contraseña "cliente").`);

  // 3. Categorias, tipos de componente y atributos: se sincronizan SIEMPRE (upsert),
  // asi una base que ya tiene productos tambien recibe las categorias y atributos nuevos.
  // "Random" paso a llamarse "Accesorios": en una base vieja se renombra (asi conserva sus productos)
  const vieja = await prisma.categoria.findUnique({ where: { nombre: "Random" } });
  if (vieja && !(await prisma.categoria.findUnique({ where: { nombre: "Accesorios" } }))) {
    await prisma.categoria.update({ where: { idCategoria: vieja.idCategoria }, data: { nombre: "Accesorios", nombreEN: "Accessories" } });
    console.log('Categoria "Random" renombrada a "Accesorios".');
  }

  const categorias = {} as Record<NombreCategoria, number>;
  for (const nombre of CATEGORIAS) {
    const nombreEN = traduccionesCategoriasEn[nombre];
    const c = await prisma.categoria.upsert({
      where: { nombre },
      create: { nombre, nombreEN },
      update: { nombreEN },
    });
    categorias[nombre] = c.idCategoria;
  }

  const tipos = {} as Record<TipoComponente, number>;
  const atributos = {} as Record<TipoComponente, Record<string, number>>;
  for (const [nombre, lista] of entries(atributosPorTipo)) {
    const nombreEN = traduccionesTiposEn[nombre];
    const tipo = await prisma.tipoComponente.upsert({
      where: { nombre },
      create: { nombre, nombreEN },
      update: { nombreEN },
    });
    tipos[nombre] = tipo.idTipoComponente;
    atributos[nombre] = {};
    for (const a of lista as readonly AtributoSeed[]) {
      const datos = {
        nombreEN: a.nombreEN,
        unidad: a.unidad ?? null,
        numerico: a.numerico ?? false,
        opciones: [...(a.opciones ?? [])],
        mejorValor: (mejorValorPorAtributo[nombre] as Record<string, string> | undefined)?.[a.nombre] ?? null,
      };
      const atributo = await prisma.atributoTecnico.upsert({
        where: {
          idTipoComponente_nombre: {
            idTipoComponente: tipo.idTipoComponente,
            nombre: a.nombre,
          },
        },
        create: {
          idTipoComponente: tipo.idTipoComponente,
          nombre: a.nombre,
          ...datos,
        },
        update: datos,
      });
      atributos[nombre][a.nombre] = atributo.idAtributo;
    }
  }
  console.log(
    `${CATEGORIAS.length} categorias y ${Object.keys(tipos).length} tipos de componente sincronizados.`,
  );

  // Marca por nombre: la crea si no existe
  const marca = (nombre: string) => ({
    connectOrCreate: { where: { nombre }, create: { nombre } },
  });

  // 4. Catálogo: se crean los productos que todavía no existen (se buscan por nombre).
  // Así una base que ya tenía productos recibe los nuevos, sin duplicar ni pisar
  // lo que el admin haya cambiado en los existentes. Las imagenes son siempre locales.
  const catalogoVacio = (await prisma.producto.count()) === 0;
  const idsPorNombre: Record<string, number> = {};
  const idExistente = async (nombre: string) =>
    (await prisma.producto.findFirst({ where: { nombre }, select: { idProducto: true } }))?.idProducto;
  let productosCreados = 0;

  for (const c of todosLosComponentes) {
    const existente = await idExistente(c.nombre);
    if (existente) {
      idsPorNombre[c.nombre] = existente;
      continue;
    }
    const producto = await prisma.producto.create({
      data: {
        nombre: c.nombre,
        descripcion: c.descripcion,
        marca: marca(c.marca),
        precio: c.precio,
        stock: c.stock,
        imagenUrl: imagenDeProducto(c),
        categoria: { connect: { idCategoria: categorias[c.categoria] } },
        componentePC: {
          create: {
            idTipoComponente: tipos[c.tipo],
            wattsRequeridos: c.watts,
            valoresAtributo: {
              create: Object.entries(c.valores).map(([atributo, valor]) => ({
                idAtributo: atributos[c.tipo][atributo],
                valor: valor as string,
              })),
            },
          },
        },
      },
    });
    idsPorNombre[c.nombre] = producto.idProducto;
    productosCreados++;
  }

  for (const p of todosLosOtros) {
    const existente = await idExistente(p.nombre);
    if (existente) {
      idsPorNombre[p.nombre] = existente;
      continue;
    }
    const producto = await prisma.producto.create({
      data: {
        nombre: p.nombre,
        descripcion: p.descripcion,
        marca: marca(p.marca),
        precio: p.precio,
        stock: p.stock,
        imagenUrl: imagenDeProducto(p),
        categoria: { connect: { idCategoria: categorias[p.categoria] } },
      },
    });
    idsPorNombre[p.nombre] = producto.idProducto;
    productosCreados++;
  }
  console.log(`Productos nuevos creados: ${productosCreados}.`);

  // IMAGENES LOCALES: se ejecuta SIEMPRE. Los productos del seed pasan a su imagen local si
  // quedaron sin imagen, con una URL externa (la demo no depende de internet) o con una imagen
  // del seed que cambio (ej. la ilustracion que se reemplazo por una foto). Las que subio el admin no se tocan.
  // Tambien se vuelven a copiar a uploads/ las del seed (por si se borro la carpeta).
  let imagenesActualizadas = 0;
  for (const p of todosLosProductos) {
    const id = idsPorNombre[p.nombre];
    if (!id) continue;
    const actual = (await prisma.producto.findUnique({ where: { idProducto: id }, select: { imagenUrl: true } }))?.imagenUrl ?? null;
    const local = imagenDeProducto(p);
    if (actual === local || (esImagenLocal(actual) && !esImagenDelSeed(actual))) continue;
    await prisma.producto.update({ where: { idProducto: id }, data: { imagenUrl: local } });
    if (actual && esImagenDelSeed(actual)) borrarImagenDelSeed(actual);
    imagenesActualizadas++;
  }
  if (imagenesActualizadas) console.log(`Imagenes actualizadas a la local del seed: ${imagenesActualizadas}.`);

  // Armado de ejemplo: solo en una base nueva
  // (los tipos de notificacion se sincronizan siempre con upsert más abajo)
  if (catalogoVacio) {
    const piezas: {
      nombre: (typeof componentes)[number]["nombre"];
      cantidad: number;
    }[] = [
      { nombre: "Ryzen 5 7600", cantidad: 1 },
      { nombre: "B650M Gaming", cantidad: 1 },
      { nombre: "Fury Beast 16GB DDR5", cantidad: 2 },
      { nombre: "Dual GeForce RTX 5060 8GB", cantidad: 1 },
      { nombre: "SSD 990 EVO 1TB", cantidad: 1 },
    ];
    const potenciaWatts = piezas.reduce(
      (total, p) =>
        total +
        componentes.find((c) => c.nombre === p.nombre)!.watts * p.cantidad,
      0,
    );
    await prisma.preset.create({
      data: {
        idUsuario: cliente.id,
        nombre: "PC Gamer AM5",
        potenciaWatts,
        componentes: {
          create: piezas.map((p) => ({
            idProducto: idsPorNombre[p.nombre],
            cantidad: p.cantidad,
          })),
        },
      },
    });

    const sinStock = todosLosProductos.filter((p) => p.stock === 0).map((p) => p.nombre);
    console.log(`Sin stock (${sinStock.length}): ${sinStock.join(", ")}`);
  }

  // DATOS DE COMPATIBILIDAD: se ejecuta SIEMPRE, asi una base que ya tenia el catalogo
  // recibe los atributos que usa el armador de PC (socket, formato, largo de GPU...).
  // Solo toca los componentes del seed (por nombre); los cargados por el admin quedan igual.
  let valoresSincronizados = 0;
  for (const c of todosLosComponentes) {
    const componente = await prisma.componentePC.findFirst({
      where: { producto: { nombre: c.nombre }, tipoComponente: { nombre: c.tipo } },
      select: { idProducto: true },
    });
    if (!componente) continue;

    for (const [atributo, valor] of Object.entries(c.valores) as [string, string][]) {
      const idAtributo = atributos[c.tipo][atributo];
      await prisma.valorAtributo.upsert({
        where: { idProducto_idAtributo: { idProducto: componente.idProducto, idAtributo } },
        create: { idProducto: componente.idProducto, idAtributo, valor },
        update: { valor },
      });
      valoresSincronizados++;
    }
  }
  console.log(`Atributos de compatibilidad sincronizados: ${valoresSincronizados}.`);

  // TRADUCCIONES: Se ejecuta SIEMPRE y guarda las traducciones al ingles en TraduccionProducto
  const traducciones: [string, { nombre: string; descripcion: string }][] = [
    ...(entries(traduccionesEn).filter(([, t]) => !!t) as [string, { nombre: string; descripcion: string }][]),
    ...todosLosProductos.filter((p) => p.en).map((p) => [p.nombre, p.en!] as [string, { nombre: string; descripcion: string }]),
  ];
  let traduccionesCargadas = 0;
  for (const [nombreOriginal, trad] of traducciones) {
    const idProducto = idsPorNombre[nombreOriginal];
    if (!idProducto) continue;

    await prisma.traduccionProducto.upsert({
      where: { idProducto_idIdioma: { idProducto, idIdioma: idsIdioma.en } },
      create: {
        idProducto,
        idIdioma: idsIdioma.en,
        nombreTraducido: trad.nombre,
        descripcionTraducida: trad.descripcion,
      },
      update: {
        nombreTraducido: trad.nombre,
        descripcionTraducida: trad.descripcion,
      },
    });
    traduccionesCargadas++;
  }
  let notificacionesCargadas = 0;
  for (const notif of tiposNotificacion) {
    await prisma.tipoNotificacion.upsert({
      where: { codigo: notif.codigo },
      create: notif,
      update: {
        plantillaMensaje: notif.plantillaMensaje,
        plantillaMensajeEN: notif.plantillaMensajeEN,
        plantillaTitulo: notif.plantillaTitulo,
        plantillaTituloEN: notif.plantillaTituloEN,
      },
    });
    notificacionesCargadas++;
  }
  console.log(
    `Tipos de notificacion sincronizados: ${notificacionesCargadas}.`,
  );
  console.log(`Traducciones (en) sincronizadas: ${traduccionesCargadas}.`);

  // SERVICIOS: solo se crean los que faltan (no pisa precios ni activo cambiados por el admin)
  let serviciosCreados = 0;
  for (const [orden, sv] of servicios.entries()) {
    const existente = await prisma.servicio.findUnique({ where: { codigo: sv.codigo } });
    if (existente) continue;
    await prisma.servicio.create({
      data: {
        codigo: sv.codigo,
        grupo: sv.grupo,
        nombre: sv.nombre,
        descripcion: sv.descripcion ?? "",
        precio: sv.precio,
        orden,
        ...(sv.en && {
          traducciones: {
            create: { idIdioma: idsIdioma.en, nombreTraducido: sv.en.nombre, descripcionTraducida: sv.en.descripcion },
          },
        }),
      },
    });
    serviciosCreados++;
  }
  console.log(`Servicios nuevos creados: ${serviciosCreados}.`);

  // ALICUOTAS DE IVA: se ejecuta SIEMPRE. Lo que no esta aca queda en 21% (el default de la columna).
  for (const [categoria, alicuotaIva] of entries(alicuotasPorCategoria)) {
    const { count } = await prisma.producto.updateMany({
      where: { categoria: { nombre: categoria }, alicuotaIva: { not: alicuotaIva } },
      data: { alicuotaIva },
    });
    console.log(`Alícuota ${alicuotaIva}% en "${categoria}": ${count} productos actualizados.`);
  }

  // ACTIVIDAD DE LA DEMO (ventas, servicio tecnico, favoritos, notificaciones): una sola vez.
  // Las ventas de la demo se reconocen por el id de pago ficticio "DEMO-...".
  const demoCargada = (await prisma.venta.count({ where: { idPagoMp: { startsWith: "DEMO-" } } })) > 0;
  if (demoCargada) {
    console.log("La actividad de la demo ya estaba cargada (para recargarla: npm run demo:reset).");
  } else {
    const r = await cargarActividadDemo(admin, cliente);
    console.log(
      `Demo: ${r.ventas} ventas, ${r.solicitudes} solicitudes de servicio técnico, ` +
        `${r.favoritos} favoritos y ${r.notificaciones} notificaciones.`,
    );
  }

  // OFERTAS, DESTACADOS Y CARRUSEL DEL INICIO: una sola vez (despues de la demo, asi las ventas
  // viejas de la demo quedan con el precio normal)
  await cargarVidriera(prisma);

  // ARMADOS RECOMENDADOS de la guia del armador: una sola vez (verifica que sean compatibles)
  await cargarArmadosRecomendados(prisma);

  // Resumen: ninguna categoria puede quedar vacia
  const porCategoria = await prisma.categoria.findMany({
    select: { nombre: true, _count: { select: { productos: true } } },
    orderBy: { nombre: "asc" },
  });
  const vacias = porCategoria.filter((c) => c._count.productos === 0);
  console.log(
    `Productos por categoria: ${porCategoria.map((c) => `${c.nombre} ${c._count.productos}`).join(" | ")}`,
  );
  if (vacias.length) throw new Error(`Hay categorias sin productos: ${vacias.map((c) => c.nombre).join(", ")}`);

  console.log(`Seed finalizado correctamente (${((Date.now() - inicio) / 1000).toFixed(1)} s).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
