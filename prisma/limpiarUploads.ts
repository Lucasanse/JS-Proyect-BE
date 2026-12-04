// Parte del reset de la demo (npm run demo:reset): despues de borrar la base, borra los archivos
// que referenciaba (imagenes subidas por el admin y PDF de facturas/presupuestos).
// El seed vuelve a copiar las imagenes de los productos del seed.
import fs from "node:fs";
import { CARPETA_DOCUMENTOS, CARPETA_IMAGENES } from "../src/middlewares/subirImagen";

for (const carpeta of [CARPETA_IMAGENES, CARPETA_DOCUMENTOS]) {
  fs.rmSync(carpeta, { recursive: true, force: true });
  fs.mkdirSync(carpeta, { recursive: true });
  console.log(`Carpeta vaciada: ${carpeta}`);
}
