-- Marca de "nuevo ingreso" que pone el admin (logo en la tienda y seccion del inicio)
ALTER TABLE "productos" ADD COLUMN "nuevo_ingreso" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "productos_nuevo_ingreso_idx" ON "productos"("nuevo_ingreso");
