-- Comparaciones del comparador escritas por la IA (se guardan para no volver a llamar a la API)
-- CreateTable
CREATE TABLE "comparaciones_ia" (
    "id_comparacion" SERIAL NOT NULL,
    "id_producto_a" INTEGER NOT NULL,
    "id_producto_b" INTEGER NOT NULL,
    "idioma" TEXT NOT NULL,
    "firma" TEXT NOT NULL,
    "resumen" TEXT NOT NULL,
    "elige_a" TEXT NOT NULL,
    "elige_b" TEXT NOT NULL,
    "actualizada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comparaciones_ia_pkey" PRIMARY KEY ("id_comparacion")
);

-- CreateIndex
CREATE UNIQUE INDEX "comparaciones_ia_id_producto_a_id_producto_b_idioma_key" ON "comparaciones_ia"("id_producto_a", "id_producto_b", "idioma");

-- CreateIndex
CREATE INDEX "comparaciones_ia_id_producto_b_idx" ON "comparaciones_ia"("id_producto_b");

-- AddForeignKey
ALTER TABLE "comparaciones_ia" ADD CONSTRAINT "comparaciones_ia_id_producto_a_fkey" FOREIGN KEY ("id_producto_a") REFERENCES "productos"("id_producto") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comparaciones_ia" ADD CONSTRAINT "comparaciones_ia_id_producto_b_fkey" FOREIGN KEY ("id_producto_b") REFERENCES "productos"("id_producto") ON DELETE CASCADE ON UPDATE CASCADE;
